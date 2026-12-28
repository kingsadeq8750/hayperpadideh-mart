
import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const orderId = Number(body?.orderId);
    const paymentToken = body?.paymentToken;

    if (
      !Number.isSafeInteger(orderId) ||
      orderId <= 0 ||
      typeof paymentToken !== "string" ||
      !/^[a-f0-9]{64}$/i.test(paymentToken)
    ) {
      return NextResponse.json(
        { error: "اطلاعات درخواست پرداخت معتبر نیست." },
        { status: 400 }
      );
    }

    const merchantId = process.env.ZARINPAL_MERCHANT_ID;
    const siteUrl = process.env.NEXTAUTH_URL;

    if (!merchantId || !siteUrl) {
      console.error("ZARINPAL CONFIGURATION IS INCOMPLETE");

      return NextResponse.json(
        { error: "تنظیمات درگاه پرداخت کامل نیست." },
        { status: 500 }
      );
    }

    let baseUrl: URL;

    try {
      baseUrl = new URL(siteUrl);
    } catch {
      return NextResponse.json(
        { error: "آدرس سایت در تنظیمات معتبر نیست." },
        { status: 500 }
      );
    }

    const paymentTokenHash = createHash("sha256")
      .update(paymentToken)
      .digest("hex");

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        paymentTokenHash,
      },
      select: {
        id: true,
        total: true,
        paymentMethod: true,
        paymentStatus: true,
        stockReserved: true,
        reservationExpiresAt: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: "سفارش یا مجوز پرداخت معتبر نیست." },
        { status: 404 }
      );
    }

    if (
      order.paymentMethod !== "ONLINE" ||
      order.paymentStatus !== "PENDING" ||
      !order.stockReserved ||
      order.total <= 0
    ) {
      return NextResponse.json(
        { error: "این سفارش شرایط شروع پرداخت را ندارد." },
        { status: 400 }
      );
    }

    if (
      order.reservationExpiresAt &&
      order.reservationExpiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: "مهلت پرداخت این سفارش به پایان رسیده است." },
        { status: 400 }
      );
    }

    // اگر برای این سفارش تراکنش در انتظار وجود دارد،
    // همان لینک پرداخت دوباره استفاده می‌شود.
    const existingTransaction = await prisma.transaction.findFirst({
      where: {
        orderId: order.id,
        status: "PENDING",
        authority: { not: null },
      },
      orderBy: { createdAt: "desc" },
      select: { authority: true },
    });

    if (existingTransaction?.authority) {
      return NextResponse.json(
        {
          url: `https://sandbox.zarinpal.com/pg/StartPay/${existingTransaction.authority}`,
        },
        { status: 200 }
      );
    }

    const callbackUrl = new URL("/payment/callback", baseUrl);
    callbackUrl.searchParams.set("orderId", String(order.id));

    const response = await fetch(
      "https://sandbox.zarinpal.com/pg/v4/payment/request.json",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: order.total * 10,
          callback_url: callbackUrl.toString(),
          description: `سفارش ${order.id} هایپر پدیده`,
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error("ZARINPAL REQUEST HTTP ERROR:", response.status);

      return NextResponse.json(
        { error: "ارتباط با درگاه پرداخت ناموفق بود." },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (
      data?.data?.code !== 100 ||
      typeof data?.data?.authority !== "string" ||
      !data.data.authority
    ) {
      console.error("ZARINPAL REQUEST FAILED:", data?.data?.code);

      return NextResponse.json(
        { error: "درگاه پرداخت نتوانست درخواست را ثبت کند." },
        { status: 502 }
      );
    }

    const authority = data.data.authority;

    await prisma.transaction.create({
      data: {
        orderId: order.id,
        amount: order.total,
        status: "PENDING",
        authority,
        gateway: "ZARINPAL",
      },
    });

    return NextResponse.json(
      {
        url: `https://sandbox.zarinpal.com/pg/StartPay/${authority}`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PAYMENT REQUEST ERROR:", error);

    return NextResponse.json(
      { error: "خطای داخلی در ایجاد درخواست پرداخت." },
      { status: 500 }
    );
  }
}
