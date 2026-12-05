import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      include: {
        orders: {
          where: { status: { contains: "پرداخت شده" } },
          orderBy: { createdAt: "desc" }
        }
      },
      orderBy: { id: "desc" }
    });

    // \uFEFF برای این است که اکسل زبان فارسی را درست نشان دهد
    let csvContent = "\uFEFF"; 
    csvContent += "نام,ایمیل,شماره تماس,تعداد سفارش,مجموع خرید (تومان),برچسب‌ها\n";

    users.forEach((user) => {
      const totalSpent = user.orders.reduce((sum, order) => sum + order.total, 0);
      const orderCount = user.orders.length;
      // گرفتن شماره تلفن از آخرین سفارش کاربر
      const phone = user.orders.length > 0 ? user.orders[0].phone : "ثبت نشده";
      const tags = user.tags || "";
      
      // قرار دادن مقادیر داخل دابل کوتیشن تا اگر کاما داشتند، اکسل به هم نریزد
      const name = `"${user.name || 'بدون نام'}"`;
      const email = `"${user.email || ''}"`;
      const phoneStr = `"${phone}"`;
      const tagsStr = `"${tags}"`;

      csvContent += `${name},${email},${phoneStr},${orderCount},${totalSpent},${tagsStr}\n`;
    });

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=customers-report.csv",
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "خطا در تولید فایل" }, { status: 500 });
  }
}
