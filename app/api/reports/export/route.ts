import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
    });

    // BOM برای نمایش صحیح فارسی در اکسل
    let csvContent = "\uFEFF"; 
    csvContent += "کد سفارش,نام مشتری,شماره تماس,آدرس,مبلغ کل (تومان),وضعیت,تاریخ\n";

    orders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString("fa-IR");
      const name = `"${order.customerName}"`;
      const phone = `"${order.phone}"`;
      const address = `"${order.address.replace(/[\n\r]+/g, ' ')}"`; // حذف خطوط جدید از آدرس
      const status = `"${order.status}"`;
      
      csvContent += `${order.id},${name},${phone},${address},${order.total},${status},${date}\n`;
    });

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=sales-report.csv",
      },
    });
  } catch (error) {
    return NextResponse.json({ error: "خطا در تولید فایل" }, { status: 500 });
  }
}
