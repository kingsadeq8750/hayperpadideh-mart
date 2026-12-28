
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
  let requestingTransactionId: number | null = null;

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

    /*
     * مرحله اول:
     * بررسی تراکنش‌های قبلی و ایجاد قفل REQUESTING
     * در یک تراکنش Serializable.
     */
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

          // استفاده مجدد از پرداخت قبلی معتبر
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

          // اگر درخواست دیگری در حال ساخت باشد،
          // اجازه ساخت درخواست دوم داده نمی‌شود.
          if (
            latestTransaction &&
            latestTransaction.status === "REQUESTING"
          ) {
            return { type: "busy" as const };
          }

          // ساخت رکورد موقت برای جلوگیری از درخواست هم‌زمان
          const newTransaction = await tx.transaction.create({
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
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        }
      );
    } catch (error) {
      console.error("PAYMENT REQUEST LOCK ERROR:", error);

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

    requestingTransactionId = lockResult.transactionId;

    /*
     * مرحله دوم:
     * ارسال درخواست به زرین‌پال خارج از تراکنش دیتابیس.
     */

    const callbackUrl = new URL("/payment/callback", baseUrl);
    callbackUrl.searchParams.set("orderId", String(order.id));

    const response = await fetch(ZARINPAL_REQUEST_URL, {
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

    if (!response.ok) {
      console.error(
        "ZARINPAL REQUEST HTTP ERROR:",
        response.status
      );

      await prisma.transaction.updateMany({
        where: {
          id: requestingTransactionId,
          status: "REQUESTING",
        },
        data: {
          status: "FAILED",
        },
      });

      return NextResponse.json(
        { error: "ارتباط با درگاه پرداخت ناموفق بود." },
        { status: 502 }
      );
    }

    const data =
      (await response.json()) as ZarinpalRequestResponse;

    if (
      data?.data?.code !== 100 ||
      typeof data?.data?.authority !== "string" ||
      !data.data.authority
    ) {
      console.error(
        "ZARINPAL REQUEST FAILED:",
        data?.data?.code
      );

      await prisma.transaction.updateMany({
        where: {
          id: requestingTransactionId,
          status: "REQUESTING",
        },
        data: {
          status: "FAILED",
        },
      });

      return NextResponse.json(
        { error: "درگاه پرداخت نتوانست درخواست را ثبت کند." },
        { status: 502 }
      );
    }

    const authority = data.data.authority;

    /*
     * مرحله سوم:
     * تبدیل وضعیت REQUESTING به PENDING
     * و ذخیره authority دریافتی از زرین‌پال.
     */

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
      console.error(
        "PAYMENT TRANSACTION STATE UPDATE FAILED:",
        requestingTransactionId
      );

      return NextResponse.json(
        {
          error:
            "درخواست پرداخت ثبت شد، اما ذخیره وضعیت آن کامل نشد. برای جلوگیری از پرداخت تکراری، دوباره درخواست ندهید.",
        },
        { status: 500 }
      );
    }

    requestingTransactionId = null;

    return NextResponse.json(
      {
        url: `${ZARINPAL_START_PAY_URL}/${encodeURIComponent(
          authority
        )}`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PAYMENT REQUEST ERROR:", error);

    /*
     * در خطای نامشخص شبکه، رکورد REQUESTING را
     * عمداً آزاد نمی‌کنیم؛ ممکن است زرین‌پال درخواست
     * را دریافت کرده باشد و آزادسازی قفل باعث
     * ایجاد پرداخت تکراری شود.
     */

    return NextResponse.json(
      {
        error:
          "خطا در ایجاد درخواست پرداخت. وضعیت درخواست باید بررسی شود.",
      },
      { status: 500 }
    );
  }
}
