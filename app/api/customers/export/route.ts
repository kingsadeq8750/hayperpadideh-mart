import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";
import { logAction } from "../../../../lib/logger";

// جلوگیری از CSV Injection و خراب شدن ساختار CSV
function escapeCsv(value: string | number | null | undefined): string {
  let text = String(value ?? "");

  // جلوگیری از اجرای فرمول در نرم‌افزارهایی مانند Excel
  if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET() {
  try {
    // 1. بررسی نشست
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "لطفاً ابتدا وارد حساب کاربری شوید." },
        {
          status: 401,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 2. بررسی مجدد نقش مدیر از دیتابیس
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (currentUser?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "فقط مدیر کل اجازه دریافت خروجی اطلاعات مشتریان را دارد." },
        {
          status: 403,
          headers: { "Cache-Control": "no-store" },
        }
      );
    }

    // 3. دریافت فقط فیلدهای موردنیاز
    const users = await prisma.user.findMany({
      select: {
        name: true,
        email: true,
        tags: true,
        orders: {
          where: {
            status: { contains: "پرداخت شده" },
          },
          orderBy: {
            createdAt: "desc",
          },
          select: {
            total: true,
            phone: true,
          },
        },
      },
      orderBy: {
        id: "desc",
      },
    });

    // 4. ساخت CSV فارسی
    const header = [
      "نام",
      "ایمیل",
      "شماره تماس",
      "تعداد سفارش",
      "مجموع خرید (تومان)",
      "برچسب‌ها",
    ];

    const rows = users.map((user) => {
      const totalSpent = user.orders.reduce(
        (sum, order) => sum + order.total,
        0
      );

      const orderCount = user.orders.length;

      const phone =
        user.orders.length > 0
          ? user.orders[0].phone
          : "ثبت نشده";

      return [
        escapeCsv(user.name || "بدون نام"),
        escapeCsv(user.email || ""),
        escapeCsv(phone),
        String(orderCount),
        String(totalSpent),
        escapeCsv(user.tags || ""),
      ].join(",");
    });

    const csvContent =
      "\uFEFF" +
      header.join(",") +
      "\n" +
      rows.join("\n");

    // 5. ثبت گزارش دریافت خروجی
    await logAction(
      session.user.id,
      "دریافت خروجی اطلاعات مشتریان",
      `تعداد رکوردهای خروجی: ${users.length}`
    );

    // 6. ارسال فایل
    const dateStr = new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="customers-report-${dateStr}.csv"`,
        "Cache-Control": "private, no-store, no-cache, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("CUSTOMER EXPORT ERROR:", error);

    return NextResponse.json(
      { error: "خطا در تولید فایل خروجی مشتریان." },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}