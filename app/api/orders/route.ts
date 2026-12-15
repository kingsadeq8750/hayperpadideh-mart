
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

    // ۱. بررسی اطلاعات اصلی سفارش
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

    // ۲. اجبار به انتخاب موقعیت روی نقشه
    if (
      lat === null ||
      lat === undefined ||
      lat === "" ||
      lng === null ||
      lng === undefined ||
      lng === ""
    ) {
      return NextResponse.json(
        { error: "برای ثبت سفارش باید موقعیت خود را روی نقشه انتخاب کنید." },
        { status: 400 }
      );
    }

    const latitude = Number(lat);
    const longitude = Number(lng);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      return NextResponse.json(
        { error: "مختصات موقعیت انتخاب‌شده معتبر نیست." },
        { status: 400 }
      );
    }

    // ۳. بررسی محدوده مجاز ارسال تهران
    // این محدوده با محدوده فعلی MapPicker هماهنگ است.
    const isInsideTehran =
      latitude >= 35.55 &&
      latitude <= 35.82 &&
      longitude >= 51.15 &&
      longitude <= 51.65;

    if (!isInsideTehran) {
      return NextResponse.json(
        {
          error:
            "در حال حاضر فقط سفارش‌های داخل محدوده ارسال تهران پذیرفته می‌شوند."
        },
        { status: 400 }
      );
    }

    // ۴. ثبت سفارش و مدیریت موجودی در تراکنش
    const newOrder = await prisma.$transaction(async (tx) => {

      // مدیریت امتیازهای کاربر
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

      // بررسی و کاهش موجودی محصولات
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

        // کاهش موجودی با جلوگیری از منفی شدن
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

        // ثبت سابقه خروج کالا
        await tx.inventoryLog.create({
          data: {
            productId,
            changeAmount: -quantity,
            type: "ORDER",
            note: "خروج کالا بابت فروش سفارش",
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

      // ثبت نهایی سفارش
      return await tx.order.create({
        data: {
          customerName,
          phone,
          address,
          total: Number(total),
          items,
          userId: userId || null,
          lat: latitude,
          lng: longitude,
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

// دریافت لیست سفارش‌ها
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
