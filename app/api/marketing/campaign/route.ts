
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";
import { sendSms } from "../../../../lib/sms";

const ALLOWED_SEGMENTS = ["all", "vip", "at-risk", "new"] as const;
const MAX_RECIPIENTS = 500;

export async function POST(req: Request) {
  try {
    // احراز هویت
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "لطفاً وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    // بررسی نقش واقعی از دیتابیس
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (currentUser?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    // اعتبارسنجی ورودی
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "درخواست نامعتبر است" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی نامعتبر است" },
        { status: 400 }
      );
    }

    const { segment, message } = body as {
      segment?: unknown;
      message?: unknown;
    };

    if (
      typeof segment !== "string" ||
      !ALLOWED_SEGMENTS.includes(
        segment as (typeof ALLOWED_SEGMENTS)[number]
      )
    ) {
      return NextResponse.json(
        { error: "دسته‌بندی کمپین نامعتبر است" },
        { status: 400 }
      );
    }

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.trim().length > 2000
    ) {
      return NextResponse.json(
        { error: "متن پیامک باید بین ۱ تا ۲۰۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    const cleanMessage = message.trim();

    // دریافت اطلاعات لازم مشتریان
    const users = await prisma.user.findMany({
      where: { role: "USER" },
      select: {
        id: true,
        orders: {
          where: {
            status: {
              notIn: ["جدید", "لغو شده"],
            },
          },
          orderBy: {
            createdAt: "desc",
          },
          select: {
            total: true,
            phone: true,
            createdAt: true,
          },
        },
      },
    });

    const now = Date.now();

    const targetUsers = users.filter((user) => {
      const orders = user.orders;
      const orderCount = orders.length;

      const totalSpent = orders.reduce(
        (sum, order) => sum + order.total,
        0
      );

      const lastOrderDate = orders[0]?.createdAt;

      const daysSinceLastOrder = lastOrderDate
        ? Math.floor(
            (now - new Date(lastOrderDate).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        : 9999;

      if (segment === "all") return true;

      if (segment === "vip") {
        return orderCount >= 3 || totalSpent > 500000;
      }

      if (segment === "at-risk") {
        return daysSinceLastOrder > 30 && daysSinceLastOrder !== 9999;
      }

      if (segment === "new") {
        return orderCount === 1 && daysSinceLastOrder <= 7;
      }

      return false;
    });

    if (targetUsers.length === 0) {
      return NextResponse.json(
        { error: "هیچ کاربری در این دسته‌بندی یافت نشد" },
        { status: 400 }
      );
    }

    // محدودیت ارسال برای جلوگیری از کمپین ناخواسته بزرگ
    const recipients = targetUsers.slice(0, MAX_RECIPIENTS);

    let successCount = 0;
    let failedCount = 0;
    let mockedCount = 0;
    let skippedCount = 0;

    // ارسال جداگانه؛ خطای یک گیرنده کمپین را متوقف نمی‌کند
    for (const user of recipients) {
      const phone = user.orders[0]?.phone;

      if (!phone) {
        skippedCount++;
        continue;
      }

      try {
        const result = await sendSms(phone, cleanMessage);

        if (result.success) {
          if (result.mocked) {
            mockedCount++;
          } else {
            successCount++;
          }
        } else {
          failedCount++;
        }
      } catch {
        failedCount++;
      }
    }

    return NextResponse.json(
      {
        success: failedCount === 0 && skippedCount === 0,
        targeted: targetUsers.length,
        processed: recipients.length,
        sent: successCount,
        failed: failedCount,
        skipped: skippedCount,
        mocked: mockedCount,
        limited: targetUsers.length > MAX_RECIPIENTS,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    console.error("MARKETING CAMPAIGN ERROR");

    return NextResponse.json(
      { error: "خطا در اجرای کمپین پیامکی" },
      { status: 500 }
    );
  }
}
