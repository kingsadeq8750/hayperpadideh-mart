import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      customerName,
      phone,
      address,
      total,
      items,
      userId,
      lat,
      lng,
      discountAmount,
      couponCode,
      customerNotes,
      pointsUsed,
    } = body;

    if (
      !customerName ||
      !phone ||
      !address ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !Number.isFinite(Number(total)) ||
      Number(total) < 0
    ) {
      return NextResponse.json(
        { error: "اطلاعات سفارش معتبر نیست." },
        { status: 400 }
      );
    }

    const newOrder = await prisma.$transaction(async (tx) => {

      // ۱. مدیریت امتیازهای کاربر
      if (userId) {
        const user = await tx.user.findUnique({
          where: { id: userId },
        });

        const usedPoints = Number(pointsUsed || 0);

        if (
          !Number.isInteger(usedPoints) ||
          usedPoints < 0
        ) {
          throw new Error("مقدار امتیاز مصرفی معتبر نیست.");
        }

        if (usedPoints > 0) {
          if (!user || user.points < usedPoints) {
            throw new Error("امتیاز کافی برای استفاده ندارید.");
          }

          await tx.user.update({
            where: { id: userId },
            data: {
              points: { decrement: usedPoints },
            },
          });
        }

        // هر ۱۰ هزار تومان = یک امتیاز
        const earnedPoints = Math.floor(
          Number(total) / 10000
        );

        if (earnedPoints > 0) {
          await tx.user.update({
            where: { id: userId },
            data: {
              points: { increment: earnedPoints },
            },
          });
        }
      }

      // ۲. بررسی و کاهش موجودی محصولات
      for (const item of items) {
        const productId = Number(item.id);
        const quantity = Number(item.quantity);

        if (
          !Number.isInteger(productId) ||
          productId <= 0 ||
          !Number.isInteger(quantity) ||
          quantity <= 0
        ) {
          throw new Error("اطلاعات محصول یا تعداد آن معتبر نیست.");
        }

        const product = await tx.product.findUnique({
          where: { id: productId },
        });

        if (!product) {
          throw new Error(`محصول ${item.name} یافت نشد.`);
        }

        if (product.stock < quantity) {
          throw new Error(`موجودی ${product.name} کافی نیست.`);
        }

        // کاهش موجودی با شرط جلوگیری از موجودی منفی
        const updated = await tx.product.updateMany({
          where: {
            id: productId,
            stock: { gte: quantity },
          },
          data: {
            stock: { decrement: quantity },
          },
        });

        if (updated.count !== 1) {
          throw new Error(`موجودی ${product.name} کافی نیست.`);
        }

        // ۳. ثبت سابقه خروج کالا
        await tx.inventoryLog.create({
          data: {
            productId,
            changeAmount: -quantity,
            type: "ORDER",
            note: `خروج کالا بابت فروش سفارش`,
          },
        });

        // غیرفعال کردن محصول در صورت اتمام موجودی
        const remainingProduct = await tx.product.findUnique({
          where: { id: productId },
          select: { stock: true },
        });

        if (remainingProduct?.stock === 0) {
          await tx.product.update({
            where: { id: productId },
            data: { isActive: false },
          });
        }
      }

      // ۴. ثبت نهایی سفارش
      return await tx.order.create({
        data: {
          customerName,
          phone,
          address,
          total: Number(total),
          items,
          userId: userId || null,
          lat: lat != null ? Number(lat) : null,
          lng: lng != null ? Number(lng) : null,
          discountAmount: Number(discountAmount || 0),
          couponCode: couponCode || null,
          customerNotes: customerNotes || null,
          status: "جدید",
        },
      });
    });

    return NextResponse.json(newOrder, { status: 201 });

  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "خطا در ثبت سفارش";

    return NextResponse.json(
      { error: message },
      { status: 400 }
    );
  }
}

// ۵. دریافت لیست سفارش‌ها
export async function GET() {
  try {
    const orders = await prisma.order.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(orders, { status: 200 });

  } catch {
    return NextResponse.json(
      { error: "خطا در دریافت سفارشات" },
      { status: 500 }
    );
  }
}