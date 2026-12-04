import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(request: NextRequest) {
  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin");

  if (isAdminRoute) {
    // بررسی توکن به صورت سبک (بدون ایمپورت کردن دیتابیس و bcrypt)
    const token = await getToken({ req: request, secret: process.env.AUTH_SECRET });
    
    // اگر کاربر لاگین نبود یا نقشش ادمین نبود
    if (!token || token.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", request.nextUrl));
    }
  }
}

export const config = {
  matcher: ["/admin/:path*", "/admin"],
}
