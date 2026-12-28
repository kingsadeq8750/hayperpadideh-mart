
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

type VerifyRequest = {
  authority?: unknown;
  orderId?: unknown;
  status?: unknown;
};

type ZarinpalResponse = {
  data?: {
    code?: number;
    ref_id?: string | number;
  };
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as VerifyRequest;

    const orderId = Number(body.orderId);
    const authority = body.authority;
    const callbackStatus = body.status;

    if (
      !Number.isSafeInteger(orderId) ||
      orderId <= 0 ||
      typeof authority !== "string" ||
      authority.length < 1 ||
      authority.length > 100 ||
      !["OK", "NOK"].includes(String(callbackStatus))
    ) {
      return NextResponse.json(
        { error: "اطلاعات بازگشت از درگاه معتبر نیست." },
        { status: 400 }
      );
    }

    const transaction = await prisma.transaction.findFirst({
      where: {
        orderId,
        authority,
        gateway: "ZARINPAL",
      },
      include: {
        order: true,
      },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: "تراکنش معتبر برای این سفارش پیدا نشد." },
        { status: 404 }
      );
    }

    const order = transaction.order;

    if (
      order.paymentMethod !== "ONLINE" ||
      transaction.amount <= 0 ||
      transaction.amount !== order.total
    ) {
      return NextResponse.json(
        { error: "اطلاعات سفارش و تراکنش معتبر نیست." },
        { status: 400 }
      );
    }

    // پرداختی که قبلاً در دیتابیس ثبت شده است.
    // این کنترل باید قبل از بررسی stockReserved باشد.
    if (
      order.paymentStatus === "PAID" &&
      transaction.status === "VERIFIED"
    ) {
      return NextResponse.json(
        { success: true, alreadyVerified: true },
        { status: 200 }
      );
    }

    if (
      order.paymentStatus !== "PENDING" ||
      transaction.status !== "PENDING"
    ) {
      return NextResponse.json(
        { error: "وضعیت سفارش اجازه تأیید پرداخت را نمی‌دهد." },
        { status: 409 }
      );
    }

    if (!order.stockReserved) {
      return NextResponse.json(
        { error: "رزرو موجودی این سفارش معتبر نیست." },
        { status: 409 }
      );
    }

    // نتیجه NOK به‌تنهایی قابل اعتماد نیست.
    if (callbackStatus === "NOK") {
      return NextResponse.json(
        {
          success: false,
          pending: true,
          message: "پرداخت هنوز از سمت درگاه تأیید نشده است.",
        },
        { status: 202 }
      );
    }

    const merchantId = process.env.ZARINPAL_MERCHANT_ID;

    if (!merchantId) {
      console.error("ZARINPAL MERCHANT ID IS NOT CONFIGURED");

      return NextResponse.json(
        { error: "تنظیمات درگاه پرداخت کامل نیست." },
        { status: 500 }
      );
    }

    const response = await fetch(
      "https://sandbox.zarinpal.com/pg/v4/payment/verify.json",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          merchant_id: merchantId,
          amount: transaction.amount * 10,
          authority,
        }),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      console.error(
        "ZARINPAL VERIFY HTTP ERROR:",
        response.status
      );

      return NextResponse.json(
        {
          pending: true,
          error: "ارتباط با درگاه برقرار نشد؛ وضعیت پرداخت مشخص نیست.",
        },
        { status: 502 }
      );
    }

    const gatewayData =
      (await response.json()) as ZarinpalResponse;

    const gatewayCode = gatewayData?.data?.code;
    const refId = gatewayData?.data?.ref_id;

    if (
      (gatewayCode !== 100 && gatewayCode !== 101) ||
      (typeof refId !== "string" &&
        typeof refId !== "number")
    ) {
      return NextResponse.json(
        {
          pending: true,
          error: "درگاه پرداخت را تأیید نکرد؛ سفارش در انتظار بررسی است.",
        },
        { status: 202 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const transactionUpdate =
        await tx.transaction.updateMany({
          where: {
            id: transaction.id,
            orderId,
            authority,
            gateway: "ZARINPAL",
            amount: order.total,
            status: "PENDING",
          },
          data: {
            status: "VERIFIED",
            refId: String(refId),
          },
        });

      if (transactionUpdate.count !== 1) {
        const latestTransaction =
          await tx.transaction.findUnique({
            where: { id: transaction.id },
          });

        const latestOrder = await tx.order.findUnique({
          where: { id: orderId },
        });

        if (
          latestTransaction?.status === "VERIFIED" &&
          latestOrder?.paymentStatus === "PAID"
        ) {
          return;
        }

        throw new Error("TRANSACTION_STATE_CHANGED");
      }

      const orderUpdate = await tx.order.updateMany({
        where: {
          id: orderId,
          paymentMethod: "ONLINE",
          paymentStatus: "PENDING",
          stockReserved: true,
          total: transaction.amount,
        },
        data: {
          paymentStatus: "PAID",
          status: "پرداخت شده - در حال آماده‌سازی",
          stockReserved: false,
          reservationExpiresAt: null,
          paymentTokenHash: null,
        },
      });

      if (orderUpdate.count !== 1) {
        throw new Error("ORDER_STATE_CHANGED");
      }
    });

    return NextResponse.json(
      { success: true },
      { status: 200 }
    );
  } catch (error) {
    console.error("PAYMENT VERIFY ERROR:", error);

    return NextResponse.json(
      { error: "خطا در بررسی و ثبت نتیجه پرداخت." },
      { status: 500 }
    );
  }
}
