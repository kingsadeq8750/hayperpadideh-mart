import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, orderId, description } = body;

    const ZARINPAL_REQUEST_URL = "https://sandbox.zarinpal.com/pg/v4/payment/request.json";
    const BASE_URL = "https://hayperpadideh-mart.vercel.app"; 

    const res = await fetch(ZARINPAL_REQUEST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        merchant_id: "00000000-0000-0000-0000-000000000000",
        amount: amount * 10,
        callback_url: `${BASE_URL}/payment/callback?orderId=${orderId}`,
        description: description || "خرید از فروشگاه",
      }),
    });

    const data = await res.json();

    if (data.data && data.data.code === 100) {
      const authority = data.data.authority;
      
      // 👇 ثبت تراکنش در دیتابیس با وضعیت در انتظار
      await prisma.transaction.create({
        data: {
          orderId: Number(orderId),
          amount: Number(amount),
          status: "PENDING",
          authority: authority,
        }
      });

      const paymentUrl = `https://sandbox.zarinpal.com/pg/StartPay/${authority}`;
      return NextResponse.json({ url: paymentUrl }, { status: 200 });
    } else {
      return NextResponse.json({ error: "خطا در ایجاد تراکنش" }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: "خطای سرور" }, { status: 500 });
  }
}