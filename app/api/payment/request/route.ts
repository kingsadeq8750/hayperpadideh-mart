import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../../lib/prisma";

type ZarinpalRequestResponse = {
  data?: {
    code?: number;
    authority?: string;
  };
};

const ZARINPAL_REQUEST_URL =
  "https://sandbox.zarinpal.com/pg/v4/payment/request.json";

const ZARINPAL_START_PAY_URL =
  "https://sandbox.zarinpal.com/pg/StartPay";

export async function POST(request: Request) {
  try {
    let body: { orderId?: unknown; paymentToken?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات درخواست پرداخت معتبر نیست." },
        { status: 400 }
      );
    }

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

    if (
      baseUrl.protocol !== "https:" &&
      baseUrl.protocol !== "http:"
    ) {
      return NextResponse.json(
        { error: "پروتکل آدرس سایت معتبر نیست." },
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

    let lockResult:
      | { type: "existing"; authority: string }
      | { type: "locked"; transactionId: number }
      | { type: "busy" };

    try {
      lockResult = await prisma.$transaction(
        async (tx) => {
          const latestTransaction =
            await tx.transaction.findFirst({
              where: {
                orderId: order.id,
                gateway: "ZARINPAL",
              },
              orderBy: {
                createdAt: "desc",
              },
            });

          if (
            latestTransaction &&
            latestTransaction.status === "PENDING" &&
            latestTransaction.authority &&
            latestTransaction.amount === order.total
          ) {
            return {
              type: "existing" as const,
              authority: latestTransaction.authority,
            };
          }

          // وضعیت REQUESTING نامشخص است؛ قفل را آزاد نمی‌کنیم.
          if (
            latestTransaction &&
            latestTransaction.status === "REQUESTING"
          ) {
            return { type: "busy" as const };
          }

          const newTransaction =
            await tx.transaction.create({
              data: {
                orderId: order.id,
                amount: order.total,
                status: "REQUESTING",
                gateway: "ZARINPAL",
                authority: null,
              },
            });

          return {
            type: "locked" as const,
            transactionId: newTransaction.id,
          };
        },
        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        }
      );
    } catch {
      return NextResponse.json(
        {
          error:
            "درخواست پرداخت دیگری در حال پردازش است. کمی بعد دوباره تلاش کنید.",
        },
        { status: 409 }
      );
    }

    if (lockResult.type === "existing") {
      return NextResponse.json(
        {
          url: `${ZARINPAL_START_PAY_URL}/${encodeURIComponent(
            lockResult.authority
          )}`,
        },
        { status: 200 }
      );
    }

    if (lockResult.type === "busy") {
      return NextResponse.json(
        {
          error:
            "درخواست پرداخت قبلی هنوز در حال پردازش است. لطفاً کمی بعد تلاش کنید.",
        },
        { status: 409 }
      );
    }

    const requestingTransactionId = lockResult.transactionId;

    const callbackUrl = new URL("/payment/callback", baseUrl);
    callbackUrl.searchParams.set("orderId", String(order.id));

    let response: Response;

    try {
      response = await fetch(ZARINPAL_REQUEST_URL, {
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
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      // نتیجه نامشخص است؛ قفل را حفظ می‌کنیم.
      return NextResponse.json(
        {
          error:
            "نتیجه درخواست پرداخت مشخص نیست. برای جلوگیری از پرداخت تکراری، دوباره تلاش نکنید.",
        },
        { status: 502 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            "پاسخ درگاه قابل تأیید نیست؛ وضعیت درخواست نامشخص است.",
        },
        { status: 502 }
      );
    }

    let data: ZarinpalRequestResponse;

    try {
      data = (await response.json()) as ZarinpalRequestResponse;
    } catch {
      return NextResponse.json(
        {
          error:
            "پاسخ درگاه قابل بررسی نیست؛ وضعیت درخواست نامشخص است.",
        },
        { status: 502 }
      );
    }

    if (
      data?.data?.code !== 100 ||
      typeof data?.data?.authority !== "string" ||
      !data.data.authority
    ) {
      return NextResponse.json(
        { error: "درگاه پرداخت نتوانست درخواست را تأیید کند." },
        { status: 502 }
      );
    }

    const authority = data.data.authority;

    const transactionUpdate =
      await prisma.transaction.updateMany({
        where: {
          id: requestingTransactionId,
          orderId: order.id,
          gateway: "ZARINPAL",
          amount: order.total,
          status: "REQUESTING",
          authority: null,
        },
        data: {
          status: "PENDING",
          authority,
        },
      });

    if (transactionUpdate.count !== 1) {
      return NextResponse.json(
        {
          error:
            "وضعیت درخواست پرداخت تغییر کرده است. برای جلوگیری از پرداخت تکراری، دوباره درخواست ندهید.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        url: `${ZARINPAL_START_PAY_URL}/${encodeURIComponent(
          authority
        )}`,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        error:
          "خطا در ایجاد درخواست پرداخت. وضعیت پرداخت را بررسی کنید.",
      },
      { status: 500 }
    );
  }
}