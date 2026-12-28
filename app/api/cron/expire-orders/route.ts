
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

type ZarinpalVerifyResponse = {
  data?: {
    code?: number;
    ref_id?: string | number;
  };
};

type ReservedItem = {
  id: number;
  quantity: number;
};

const ZARINPAL_VERIFY_URL =
  "https://sandbox.zarinpal.com/pg/v4/payment/verify.json";

const DEFINITIVE_FAILURE_CODES = [-21, -22, -51];

function parseOrderItems(value: unknown): ReservedItem[] | null {
  if (!Array.isArray(value) || value.length === 0) {
    return null;
  }

  const quantities = new Map<number, number>();

  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      Array.isArray(item)
    ) {
      return null;
    }

    const record = item as Record<string, unknown>;
    const id = record.id;
    const quantity = record.quantity;

    if (
      !Number.isSafeInteger(id) ||
      Number(id) <= 0 ||
      !Number.isSafeInteger(quantity) ||
      Number(quantity) <= 0
    ) {
      return null;
    }

    const productId = Number(id);
    const itemQuantity = Number(quantity);
    const totalQuantity =
      (quantities.get(productId) || 0) + itemQuantity;

    if (
      !Number.isSafeInteger(totalQuantity) ||
      totalQuantity > 1000
    ) {
      return null;
    }

    quantities.set(productId, totalQuantity);
  }

  return Array.from(quantities.entries()).map(
    ([id, quantity]) => ({ id, quantity })
  );
}

async function markOrderAsPaid(
  orderId: number,
  transactionId: number,
  authority: string,
  amount: number,
  refId: string,
  now: Date
): Promise<boolean> {
  try {
    return await prisma.$transaction(async (tx) => {
      const currentOrder = await tx.order.findUnique({
        where: { id: orderId },
      });

      const currentTransaction =
        await tx.transaction.findUnique({
          where: { id: transactionId },
        });

      if (!currentOrder || !currentTransaction) {
        return false;
      }

      if (
        currentOrder.paymentStatus === "PAID" &&
        currentTransaction.status === "VERIFIED"
      ) {
        return true;
      }

      if (
        currentOrder.paymentStatus !== "PENDING" ||
        !currentOrder.stockReserved ||
        !currentOrder.reservationExpiresAt ||
        currentOrder.reservationExpiresAt > now ||
        currentOrder.total !== amount
      ) {
        return false;
      }

      if (currentTransaction.status === "PENDING") {
        const transactionUpdate =
          await tx.transaction.updateMany({
            where: {
              id: transactionId,
              orderId,
              gateway: "ZARINPAL",
              authority,
              amount,
              status: "PENDING",
            },
            data: {
              status: "VERIFIED",
              refId,
            },
          });

        if (transactionUpdate.count !== 1) {
          return false;
        }
      } else if (currentTransaction.status !== "VERIFIED") {
        return false;
      }

      const orderUpdate = await tx.order.updateMany({
        where: {
          id: orderId,
          paymentMethod: "ONLINE",
          paymentStatus: "PENDING",
          stockReserved: true,
          total: amount,
          reservationExpiresAt: { lte: now },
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

      return true;
    });
  } catch (error) {
    console.error(
      "EXPIRED ORDER PAYMENT RECONCILIATION ERROR:",
      orderId,
      error
    );

    return false;
  }
}

async function releaseExpiredOrder(
  order: {
    id: number;
    items: unknown;
    userId: string | null;
    pointsUsed: number;
    pointsApplied: boolean;
  },
  now: Date
): Promise<boolean> {
  const items = parseOrderItems(order.items);

  if (!items) {
    console.error(
      "INVALID ORDER ITEMS - RESERVATION NOT RELEASED:",
      order.id
    );
    return false;
  }

  return prisma.$transaction(async (tx) => {
    // این شرط مانع آزادسازی دوباره موجودی می‌شود.
    const orderUpdate = await tx.order.updateMany({
      where: {
        id: order.id,
        paymentMethod: "ONLINE",
        paymentStatus: "PENDING",
        stockReserved: true,
        reservationExpiresAt: { lte: now },
      },
      data: {
        paymentStatus: "FAILED",
        status: "لغو شده",
        stockReserved: false,
        pointsApplied: false,
        reservationExpiresAt: null,
        paymentTokenHash: null,
      },
    });

    if (orderUpdate.count !== 1) {
      return false;
    }

    // بازگرداندن موجودی محصولات
    for (const item of items) {
      const productUpdate = await tx.product.updateMany({
        where: { id: item.id },
        data: {
          stock: { increment: item.quantity },
        },
      });

      if (productUpdate.count !== 1) {
        throw new Error(
          `PRODUCT_NOT_FOUND_${item.id}`
        );
      }

      await tx.inventoryLog.create({
        data: {
          productId: item.id,
          changeAmount: item.quantity,
          type: "PAYMENT_EXPIRED",
          note: `آزادسازی رزرو سفارش منقضی‌شده شماره ${order.id}`,
        },
      });
    }

    // بازگرداندن امتیاز مصرف‌شده
    if (order.pointsApplied && order.pointsUsed > 0) {
      if (!order.userId) {
        throw new Error("ORDER_USER_NOT_FOUND");
      }

      const pointsUpdate = await tx.user.updateMany({
        where: { id: order.userId },
        data: {
          points: { increment: order.pointsUsed },
        },
      });

      if (pointsUpdate.count !== 1) {
        throw new Error("POINTS_RESTORE_FAILED");
      }
    }

    // بستن تراکنش‌های پرداخت باز
    await tx.transaction.updateMany({
      where: {
        orderId: order.id,
        gateway: "ZARINPAL",
        status: {
          in: ["PENDING", "REQUESTING"],
        },
      },
      data: {
        status: "FAILED",
      },
    });

    return true;
  });
}

export async function POST(request: Request) {
  try {
    const cronSecret = process.env.CRON_SECRET;
    const authorization = request.headers.get("authorization");

    if (
      !cronSecret ||
      authorization !== `Bearer ${cronSecret}`
    ) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 401 }
      );
    }

    const merchantId = process.env.ZARINPAL_MERCHANT_ID;
    const now = new Date();

    const expiredOrders = await prisma.order.findMany({
      where: {
        paymentMethod: "ONLINE",
        paymentStatus: "PENDING",
        stockReserved: true,
        reservationExpiresAt: {
          lte: now,
        },
      },
      select: {
        id: true,
        total: true,
        items: true,
        userId: true,
        pointsUsed: true,
        pointsApplied: true,
      },
      orderBy: {
        reservationExpiresAt: "asc",
      },
      take: 30,
    });

    let released = 0;
    let confirmedPaid = 0;
    let skipped = 0;
    let errors = 0;

    for (const order of expiredOrders) {
      try {
        const transactions =
          await prisma.transaction.findMany({
            where: {
              orderId: order.id,
              gateway: "ZARINPAL",
            },
            orderBy: {
              createdAt: "desc",
            },
          });

        let uncertain = false;
        let paid = false;

        for (const transaction of transactions) {
          if (transaction.status === "FAILED") {
            continue;
          }

          if (transaction.status === "VERIFIED") {
            if (
              transaction.amount !== order.total ||
              !transaction.authority ||
              !transaction.refId
            ) {
              uncertain = true;
              break;
            }

            paid = await markOrderAsPaid(
              order.id,
              transaction.id,
              transaction.authority,
              transaction.amount,
              transaction.refId,
              now
            );

            if (!paid) {
              uncertain = true;
            }

            break;
          }

          if (transaction.status === "REQUESTING") {
            const isStale =
              transaction.createdAt.getTime() <=
              Date.now() - 2 * 60 * 1000;

            if (!isStale) {
              uncertain = true;
              break;
            }

            const staleUpdate =
              await prisma.transaction.updateMany({
                where: {
                  id: transaction.id,
                  status: "REQUESTING",
                  authority: null,
                },
                data: {
                  status: "FAILED",
                },
              });

            if (staleUpdate.count !== 1) {
              uncertain = true;
              break;
            }

            continue;
          }

          if (transaction.status === "PENDING") {
            if (
              !transaction.authority ||
              transaction.amount !== order.total ||
              !merchantId
            ) {
              uncertain = true;
              break;
            }

            let gatewayData: ZarinpalVerifyResponse;

            try {
              const response = await fetch(
                ZARINPAL_VERIFY_URL,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                  },
                  body: JSON.stringify({
                    merchant_id: merchantId,
                    amount: transaction.amount * 10,
                    authority: transaction.authority,
                  }),
                  cache: "no-store",
                  signal: AbortSignal.timeout(15000),
                }
              );

              if (!response.ok) {
                uncertain = true;
                break;
              }

              gatewayData =
                (await response.json()) as ZarinpalVerifyResponse;
            } catch {
              uncertain = true;
              break;
            }

            const code = gatewayData?.data?.code;
            const refId = gatewayData?.data?.ref_id;

            if (
              (code === 100 || code === 101) &&
              (typeof refId === "string" ||
                typeof refId === "number")
            ) {
              paid = await markOrderAsPaid(
                order.id,
                transaction.id,
                transaction.authority,
                transaction.amount,
                String(refId),
                now
              );

              if (!paid) {
                uncertain = true;
              }

              break;
            }

            if (
              typeof code === "number" &&
              DEFINITIVE_FAILURE_CODES.includes(code)
            ) {
              const failedUpdate =
                await prisma.transaction.updateMany({
                  where: {
                    id: transaction.id,
                    status: "PENDING",
                    authority: transaction.authority,
                  },
                  data: {
                    status: "FAILED",
                  },
                });

              if (failedUpdate.count !== 1) {
                uncertain = true;
                break;
              }

              continue;
            }

            // پاسخ نامشخص یا خطای ناشناخته:
            // موجودی را آزاد نمی‌کنیم.
            uncertain = true;
            break;
          }

          uncertain = true;
          break;
        }

        if (paid) {
          confirmedPaid++;
          continue;
        }

        if (uncertain) {
          skipped++;
          continue;
        }

        const wasReleased = await releaseExpiredOrder(
          order,
          now
        );

        if (wasReleased) {
          released++;
        }
      } catch (error) {
        errors++;

        console.error(
          "EXPIRED ORDER PROCESSING ERROR:",
          order.id,
          error
        );
      }
    }

    return NextResponse.json(
      {
        success: true,
        checked: expiredOrders.length,
        released,
        confirmedPaid,
        skipped,
        errors,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("EXPIRED ORDERS CRON ERROR:", error);

    return NextResponse.json(
      { error: "خطا در بررسی سفارش‌های منقضی‌شده." },
      { status: 500 }
    );
  }
}
