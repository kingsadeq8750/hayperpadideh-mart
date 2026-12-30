
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

const ALLOWED_STATUSES = [
  "جدید",
  "در حال بررسی",
  "در حال آماده‌سازی",
  "ارسال شده",
  "تحویل داده شده",
  "لغو شده",
] as const;

type OrderStatus = (typeof ALLOWED_STATUSES)[number];

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  "جدید": ["در حال بررسی", "در حال آماده‌سازی", "لغو شده"],
  "در حال بررسی": ["در حال آماده‌سازی", "لغو شده"],
  "در حال آماده‌سازی": ["ارسال شده"],
  "ارسال شده": ["تحویل داده شده"],
  "تحویل داده شده": [],
  "لغو شده": [],
};

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" &&
    ALLOWED_STATUSES.includes(value as OrderStatus);
}

function parseOrderItems(items: Prisma.JsonValue | null) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("اطلاعات اقلام سفارش معتبر نیست.");
  }

  return items.map((item) => {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item) ||
      !("id" in item) ||
      !("quantity" in item)
    ) {
      throw new Error("اطلاعات یکی از اقلام سفارش معتبر نیست.");
    }

    const id = Number(item.id);
    const quantity = Number(item.quantity);

    if (
      !Number.isSafeInteger(id) || id <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0 || quantity > 1000
    ) {
      throw new Error("شناسه یا تعداد یکی از اقلام سفارش معتبر نیست.");
    }

    return { id, quantity };
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    const staff = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (!staff || !["ADMIN", "STAFF"].includes(staff.role)) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "شناسه سفارش نامعتبر است." },
        { status: 400 }
      );
    }

    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست." },
        { status: 400 }
      );
    }

    const allowedKeys = [
      "status",
      "preparationTime",
      "trackingCode",
      "paymentStatus",
    ];

    if (Object.keys(body).some((key) => !allowedKeys.includes(key))) {
      return NextResponse.json(
        { error: "فیلد ارسالی غیرمجاز است." },
        { status: 400 }
      );
    }

    const hasStatus = body.status !== undefined;
    const hasPreparationTime = body.preparationTime !== undefined;
    const hasTrackingCode = body.trackingCode !== undefined;
    const hasPaymentStatus = body.paymentStatus !== undefined;

    if (
      !hasStatus &&
      !hasPreparationTime &&
      !hasTrackingCode &&
      !hasPaymentStatus
    ) {
      return NextResponse.json(
        { error: "هیچ تغییری ارسال نشده است." },
        { status: 400 }
      );
    }

    if (
      hasPaymentStatus &&
      body.paymentStatus !== "PAID"
    ) {
      return NextResponse.json(
        { error: "وضعیت پرداخت ارسالی مجاز نیست." },
        { status: 400 }
      );
    }

    if (hasStatus && !isOrderStatus(body.status)) {
      return NextResponse.json(
        { error: "وضعیت سفارش معتبر نیست." },
        { status: 400 }
      );
    }

    let preparationTime: string | null | undefined;
    let trackingCode: string | null | undefined;

    if (hasPreparationTime) {
      if (
        body.preparationTime !== null &&
        (typeof body.preparationTime !== "string" ||
          body.preparationTime.trim().length > 100)
      ) {
        return NextResponse.json(
          { error: "زمان آماده‌سازی معتبر نیست." },
          { status: 400 }
        );
      }

      preparationTime =
        typeof body.preparationTime === "string"
          ? body.preparationTime.trim()
          : null;
    }

    if (hasTrackingCode) {
      if (
        body.trackingCode !== null &&
        (typeof body.trackingCode !== "string" ||
          body.trackingCode.trim().length > 150)
      ) {
        return NextResponse.json(
          { error: "کد رهگیری معتبر نیست." },
          { status: 400 }
        );
      }

      trackingCode =
        typeof body.trackingCode === "string"
          ? body.trackingCode.trim()
          : null;
    }

    const result = await prisma.$transaction(async (tx) => {
      const oldOrder = await tx.order.findUnique({
        where: { id: orderId },
      });

      if (!oldOrder) {
        throw new Error("سفارش پیدا نشد.");
      }

      if (!isOrderStatus(oldOrder.status)) {
        throw new Error("وضعیت فعلی سفارش ناشناخته است.");
      }

      const isOnlyPaymentUpdate =
        hasPaymentStatus &&
        !hasStatus &&
        !hasPreparationTime &&
        !hasTrackingCode;

      if (
        !isOnlyPaymentUpdate &&
        (oldOrder.status === "تحویل داده شده" ||
          oldOrder.status === "لغو شده")
      ) {
        throw new Error(
          "سفارش نهایی شده و امکان تغییر وضعیت آن وجود ندارد."
        );
      }

      if (hasPaymentStatus) {
        if (
          oldOrder.paymentMethod !== "CASH" ||
          oldOrder.paymentStatus !== "UNPAID" ||
          oldOrder.status === "لغو شده"
        ) {
          throw new Error(
            "ثبت دریافت وجه فقط برای سفارش نقدی پرداخت‌نشده و لغونشده مجاز است."
          );
        }
      }

      const nextStatus: OrderStatus = hasStatus
        ? body.status
        : oldOrder.status;

      if (
        hasStatus &&
        nextStatus !== oldOrder.status &&
        !TRANSITIONS[oldOrder.status].includes(nextStatus)
      ) {
        throw new Error(
          `تغییر وضعیت از «${oldOrder.status}» به «${nextStatus}» مجاز نیست.`
        );
      }

      const isOnline = oldOrder.paymentMethod === "ONLINE";
      const isPaid = oldOrder.paymentStatus === "PAID";

      if (isOnline && !isPaid && nextStatus !== oldOrder.status) {
        throw new Error(
          "سفارش آنلاین تا زمان تأیید پرداخت قابل تغییر وضعیت نیست."
        );
      }

      if (
        nextStatus === "لغو شده" &&
        (oldOrder.paymentMethod !== "CASH" ||
          oldOrder.paymentStatus !== "UNPAID")
      ) {
        throw new Error(
          "لغو این سفارش از این مسیر مجاز نیست؛ وضعیت پرداخت باید بررسی شود."
        );
      }

      if (
        hasPreparationTime &&
        nextStatus !== "در حال آماده‌سازی"
      ) {
        throw new Error(
          "زمان آماده‌سازی فقط برای سفارش در مرحله آماده‌سازی قابل ثبت است."
        );
      }

      if (
        hasTrackingCode &&
        nextStatus !== "در حال آماده‌سازی" &&
        nextStatus !== "ارسال شده"
      ) {
        throw new Error(
          "کد رهگیری فقط برای سفارش در مرحله آماده‌سازی یا ارسال قابل ثبت است."
        );
      }

      if (nextStatus === "لغو شده") {
        const items = parseOrderItems(oldOrder.items);

        for (const item of items) {
          const product = await tx.product.findUnique({
            where: { id: item.id },
            select: { id: true },
          });

          if (!product) {
            throw new Error(
              "یکی از محصولات سفارش پیدا نشد؛ لغو انجام نشد."
            );
          }

          await tx.product.update({
            where: { id: item.id },
            data: {
              stock: { increment: item.quantity },
              isActive: true,
            },
          });

          await tx.inventoryLog.create({
            data: {
              productId: item.id,
              changeAmount: item.quantity,
              type: "ORDER_CANCEL",
              note: `بازگشت موجودی بابت لغو سفارش #${orderId}`,
            },
          });
        }

        if (oldOrder.pointsApplied && oldOrder.pointsUsed > 0) {
          if (!oldOrder.userId) {
            throw new Error(
              "حساب کاربری سفارش برای بازگرداندن امتیاز پیدا نشد."
            );
          }

          await tx.user.update({
            where: { id: oldOrder.userId },
            data: {
              points: { increment: oldOrder.pointsUsed },
            },
          });
        }
      }

      const updateData: {
        status?: string;
        paymentStatus?: string;
        preparationTime?: string | null;
        trackingCode?: string | null;
        stockReserved?: boolean;
        reservationExpiresAt?: Date | null;
        pointsApplied?: boolean;
      } = {};

      if (hasStatus) updateData.status = nextStatus;
      if (hasPaymentStatus) updateData.paymentStatus = "PAID";
      if (hasPreparationTime) {
        updateData.preparationTime = preparationTime!;
      }
      if (hasTrackingCode) {
        updateData.trackingCode = trackingCode!;
      }

      if (nextStatus === "لغو شده") {
        updateData.stockReserved = false;
        updateData.reservationExpiresAt = null;
        updateData.pointsApplied = false;
      }

      const updated = await tx.order.updateMany({
        where: {
          id: orderId,
          status: oldOrder.status,
          paymentStatus: oldOrder.paymentStatus,
          paymentMethod: oldOrder.paymentMethod,
        },
        data: updateData,
      });

      if (updated.count !== 1) {
        throw new Error(
          "سفارش هم‌زمان تغییر کرده است؛ صفحه را تازه‌سازی کنید."
        );
      }

      if (hasStatus && nextStatus !== oldOrder.status) {
        await tx.adminLog.create({
          data: {
            userId: session.user.id,
            action: "تغییر وضعیت سفارش",
            details: `سفارش #${orderId} از «${oldOrder.status}» به «${nextStatus}» تغییر یافت.`,
          },
        });

        if (oldOrder.userId) {
          await tx.notification.create({
            data: {
              userId: oldOrder.userId,
              title: "تغییر وضعیت سفارش",
              message: `وضعیت سفارش #${orderId} به «${nextStatus}» تغییر یافت.`,
              link: "/profile",
            },
          });
        }
      }

      if (hasPaymentStatus) {
        await tx.adminLog.create({
          data: {
            userId: session.user.id,
            action: "ثبت دریافت وجه نقدی",
            details: `دریافت مبلغ ${oldOrder.total} تومان برای سفارش #${orderId} ثبت شد.`,
          },
        });
      }

      return tx.order.findUnique({
        where: { id: orderId },
      });
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "خطای داخلی سرور";

    const status =
      message === "سفارش پیدا نشد."
        ? 404
        : message.includes("مجاز") ||
            message.includes("نهایی شده") ||
            message.includes("پرداخت") ||
            message.includes("ناشناخته") ||
            message.includes("پیدا نشد") ||
            message.includes("هم‌زمان")
          ? 409
          : 500;

    if (status === 500) {
      console.error("UPDATE ORDER ERROR:", error);
    }

    return NextResponse.json(
      { error: message },
      { status }
    );
  }
}
