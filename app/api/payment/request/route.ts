import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, orderId, description } = body;

    // درگاه آزمایشی زرین‌پال
    const ZARINPAL_REQUEST_URL = "https://sandbox.zarinpal.com/pg/v4/payment/request.json";
    
    // ⚠️ مهم: آدرس بازگشت باید دامنه Vercel شما باشد
    const BASE_URL = "https://hayperpadideh-mart-new.vercel.app"; 

    const res = await fetch(ZARINPAL_REQUEST_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({
        merchant_id: "00000000-0000-0000-0000-000000000000", // مرچنت تستی
        amount: amount * 10, // زرین‌پال مبلغ را به ریال می‌گیرد (تومان * 10)
        callback_url: `${BASE_URL}/payment/callback?orderId=${orderId}`,
        description: description || "خرید از فروشگاه",
      }),
    });

    const data = await res.json();

    if (data.data && data.data.code === 100) {
      // ساخت لینک پرداخت
      const paymentUrl = `https://sandbox.zarinpal.com/pg/StartPay/${data.data.authority}`;
      return NextResponse.json({ url: paymentUrl }, { status: 200 });
    } else {
      return NextResponse.json({ error: "خطا در ایجاد تراکنش" }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: "خطای سرور" }, { status: 500 });
  }
}
