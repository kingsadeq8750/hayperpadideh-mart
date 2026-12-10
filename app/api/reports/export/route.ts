import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
    });

    // \uFEFF برای نمایش صحیح حروف فارسی در اکسل
    let csvContent = "\uFEFF"; 
    csvContent += "کد سفارش,تاریخ ثبت,نام مشتری,شماره تماس,آدرس,مبلغ کل (تومان),تخفیف (تومان),وضعیت\n";

    orders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString("fa-IR");
      // تمیز کردن متن از کاراکترهای اضافی که جدول اکسل را به هم می‌ریزد
      const name = `"${order.customerName.replace(/"/g, '""')}"`;
      const phone = `"${order.phone}"`;
      const address = `"${order.address.replace(/"/g, '""').replace(/\n/g, ' ')}"`; 
      const status = `"${order.status}"`;
      
      csvContent += `${order.id},${date},${name},${phone},${address},${order.total},${order.discountAmount},${status}\n`;
    });

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=hayper-padideh-orders.csv",
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "خطا در تولید فایل اکسل" }, { status: 500 });
  }
}