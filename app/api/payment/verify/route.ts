import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { authority, orderId } = body;

    // ۱. دریافت اطلاعات سفارش از دیتابیس برای گرفتن مبلغ
    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
    if (!order) return NextResponse.json({ error: "سفارش یافت نشد" }, { status: 404 });

    // ۲. تماس با زرین‌پال برای تایید
    const ZARINPAL_VERIFY_URL = "https://sandbox.zarinpal.com/pg/v4/payment/verify.json";
    
    const res = await fetch(ZARINPAL_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        merchant_id: "00000000-0000-0000-0000-000000000000",
        amount: order.total * 10,
        authority: authority,
      }),
    });

    const data = await res.json();

    // ۳. اگر کد ۱۰۰ یا ۱۰۱ بود (یعنی موفق)
    if (data.data && (data.data.code === 100 || data.data.code === 101)) {
      await prisma.order.update({
        where: { id: order.id },
        data: { status: "پرداخت شده - در حال آماده‌سازی" },
      });
      return NextResponse.json({ success: true }, { status: 200 });
    } else {
      return NextResponse.json({ error: "تایید پرداخت ناموفق" }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: "خطای سرور" }, { status: 500 });
  }
}
