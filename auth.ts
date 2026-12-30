
import { createHmac } from "node:crypto";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "./lib/prisma";
import bcrypt from "bcryptjs";

const MAX_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;

function createRateLimitKey(
  type: "email" | "ip",
  value: string
): string {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("AUTH_SECRET is not configured");
  }

  return createHmac("sha256", secret)
    .update(`${type}:${value}`)
    .digest("hex");
}

function getClientIp(request: Request): string | null {
  // در Vercel از هدر تنظیم‌شده توسط زیرساخت استفاده می‌کنیم.
  // در سرور داخلی، Reverse Proxy باید این هدر را خودش تنظیم کند.
  const ip = request.headers.get("x-real-ip")?.trim();

  if (!ip || ip.length > 64) {
    return null;
  }

  return ip;
}

async function isRateLimited(key: string): Promise<boolean> {
  const record = await prisma.loginRateLimit.findUnique({
    where: { key },
    select: { blockedUntil: true },
  });

  return Boolean(
    record?.blockedUntil &&
    record.blockedUntil.getTime() > Date.now()
  );
}

async function recordFailedAttempt(key: string): Promise<void> {
  await prisma.$executeRaw`
    INSERT INTO LoginRateLimit
      (\`key\`, attempts, windowStartedAt, blockedUntil, updatedAt)
    VALUES
      (${key}, 1, NOW(3), NULL, NOW(3))
    ON DUPLICATE KEY UPDATE
      attempts = IF(
        windowStartedAt <= DATE_SUB(NOW(3), INTERVAL 15 MINUTE),
        1,
        attempts + 1
      ),
      blockedUntil = IF(
        attempts >= 5,
        DATE_ADD(NOW(3), INTERVAL 15 MINUTE),
        IF(
          windowStartedAt <= DATE_SUB(NOW(3), INTERVAL 15 MINUTE),
          NULL,
          blockedUntil
        )
      ),
      windowStartedAt = IF(
        windowStartedAt <= DATE_SUB(NOW(3), INTERVAL 15 MINUTE),
        NOW(3),
        windowStartedAt
      ),
      updatedAt = NOW(3)
  `;
}

async function clearRateLimit(key: string): Promise<void> {
  await prisma.loginRateLimit.deleteMany({
    where: { key },
  });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET,
  trustHost: true,

  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials, request) {
        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";

        const password =
          typeof credentials?.password === "string"
            ? credentials.password
            : "";

        if (
          !email ||
          !password ||
          email.length > 254 ||
          password.length > 256
        ) {
          return null;
        }

        const emailKey = createRateLimitKey("email", email);
        const clientIp = getClientIp(request);
        const ipKey = clientIp
          ? createRateLimitKey("ip", clientIp)
          : null;

        // اگر ایمیل یا IP مسدود باشد، ورود انجام نمی‌شود.
        if (await isRateLimited(emailKey)) {
          return null;
        }

        if (ipKey && await isRateLimited(ipKey)) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            password: true,
            role: true,
          },
        });

        const isValid =
          user?.password
            ? await bcrypt.compare(password, user.password)
            : false;

        if (!user || !user.password || !isValid) {
          await recordFailedAttempt(emailKey);

          if (ipKey) {
            await recordFailedAttempt(ipKey);
          }

          return null;
        }

        // ورود موفق، شمارنده‌های مربوط به این ایمیل و IP را پاک می‌کند.
        await clearRateLimit(emailKey);

        if (ipKey) {
          await clearRateLimit(ipKey);
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],

  pages: {
    signIn: "/login",
  },

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        const userId =
          typeof token.id === "string" ? token.id : "";

        session.user.id = userId;

        if (userId) {
          const currentUser = await prisma.user.findUnique({
            where: { id: userId },
            select: { role: true },
          });

          session.user.role = currentUser?.role ?? "USER";
        } else {
          session.user.role = "USER";
        }
      }

      return session;
    },
  },
});
