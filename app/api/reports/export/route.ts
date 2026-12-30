
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);

  // جلوگیری از CSV Formula Injection
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
}

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const orders = await prisma.order.findMany({
      take: 5000,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        createdAt: true,
        customerName: true,
        phone: true,
        address: true,
        total: true,
        discountAmount: true,
        status: true,
      },
    });

    const rows = [
      [
        "کد سفارش",
        "تاریخ ثبت",
        "نام مشتری",
        "شماره تماس",
        "آدرس",
        "مبلغ کل (تومان)",
        "تخفیف (تومان)",
        "وضعیت",
      ].map(csvCell).join(","),
    ];

    for (const order of orders) {
      rows.push(
        [
          order.id,
          new Date(order.createdAt).toLocaleDateString("fa-IR"),
          order.customerName,
          order.phone,
          order.address,
          order.total,
          order.discountAmount,
          order.status,
        ].map(csvCell).join(",")
      );
    }

    const csvContent = "\uFEFF" + rows.join("\r\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="hayper-padideh-orders.csv"',
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    console.error("REPORT EXPORT ERROR");

    return NextResponse.json(
      { error: "خطا در تولید فایل گزارش" },
      { status: 500 }
    );
  }
}
