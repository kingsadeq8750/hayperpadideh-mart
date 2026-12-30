import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

class OrderValidationError extends Error {}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new OrderValidationError("اطلاعات سفارش معتبر نیست.");
    }

    const session = await auth();
    const authenticatedUserId = session?.user?.id || null;

    const customerName =
      typeof body.customerName === "string" ? body.customerName.trim() : "";

    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";

    const address =
      typeof body.address === "string" ? body.address.trim() : "";

    const customerNotes =
      typeof body.customerNotes === "string" ? body.customerNotes.trim() : "";

    const paymentMethod =
      typeof body.paymentMethod === "string"
        ? body.paymentMethod.toUpperCase()
        : "";

    if (
      customerName.length < 2 ||
      customerName.length > 100 ||
      phone.length < 7 ||
      phone.length > 20 ||
      !/^[0-9۰-۹+\-\s()]+$/.test(phone) ||
      address.length < 5 ||
      address.length > 1000 ||
      customerNotes.length > 1000
    ) {
      throw new OrderValidationError(
        "نام، شماره تماس یا آدرس معتبر نیست."
      );
    }

    if (!["CASH", "ONLINE"].includes(paymentMethod)) {
      throw new OrderValidationError("روش پرداخت معتبر نیست.");
    }

    if (
      !Array.isArray(body.items) ||
      body.items.length === 0 ||
      body.items.length > 100
    ) {
      throw new OrderValidationError("سبد خرید معتبر نیست.");
    }

    if (
      body.lat === null ||
      body.lat === undefined ||
      body.lat === "" ||
      body.lng === null ||
      body.lng === undefined ||
      body.lng === ""
    ) {
      throw new OrderValidationError(
        "برای ثبت سفارش باید موقعیت خود را روی نقشه انتخاب کنید."
      );
    }

    const latitude = Number(body.lat);
    const longitude = Number(body.lng);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new OrderValidationError(
        "مختصات موقعیت انتخاب‌شده معتبر نیست."
      );
    }

    const isInsideTehran =
      latitude >= 35.55 &&
      latitude <= 35.82 &&
      longitude >= 51.15 &&
      longitude <= 51.65;

    if (!isInsideTehran) {
      throw new OrderValidationError(
        "در حال حاضر فقط سفارش‌های داخل محدوده ارسال تهران پذیرفته می‌شوند."
      );
    }

    const requestedQuantities = new Map<number, number>();

    for (const item of body.items) {
      const productId = Number(item?.id);
      const quantity = Number(item?.quantity);

      if (
        !Number.isSafeInteger(productId) ||
        productId <= 0 ||
        !Number.isSafeInteger(quantity) ||
        quantity <= 0 ||
        quantity > 1000
      ) {
        throw new OrderValidationError(
          "شناسه محصول یا تعداد آن معتبر نیست."
        );
      }

      const newQuantity =
        (requestedQuantities.get(productId) || 0) + quantity;

      if (!Number.isSafeInteger(newQuantity) || newQuantity > 1000) {
        throw new OrderValidationError(
          "تعداد درخواستی محصول بیش از حد مجاز است."
        );
      }

      requestedQuantities.set(productId, newQuantity);
    }

    const productIds = Array.from(requestedQuantities.keys());

    const couponCode =
      typeof body.couponCode === "string"
        ? body.couponCode.trim().toUpperCase()
        : "";

    if (couponCode.length > 50) {
      throw new OrderValidationError("کد تخفیف معتبر نیست.");
    }

    const requestedPoints =
      body.pointsUsed === undefined ? 0 : Number(body.pointsUsed);

    if (!Number.isSafeInteger(requestedPoints) || requestedPoints < 0) {
      throw new OrderValidationError("مقدار امتیاز مصرفی معتبر نیست.");
    }

    if (!authenticatedUserId && requestedPoints > 0) {
      throw new OrderValidationError(
        "برای استفاده از امتیاز باید وارد حساب کاربری شوید."
      );
    }

    // توکن فقط برای سفارش آنلاین تولید می‌شود.
    // نسخه اصلی فقط به درخواست‌کننده برگردانده می‌شود.
    const paymentToken =
      paymentMethod === "ONLINE"
        ? randomBytes(32).toString("hex")
        : null;

    const paymentTokenHash = paymentToken
      ? createHash("sha256").update(paymentToken).digest("hex")
      : null;

    // مهلت رزرو موجودی سفارش آنلاین: ۳۰ دقیقه
    const reservationExpiresAt =
      paymentMethod === "ONLINE"
        ? new Date(Date.now() + 30 * 60 * 1000)
        : null;

    const newOrder = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      if (products.length !== productIds.length) {
        throw new OrderValidationError(
          "یک یا چند محصول در فروشگاه وجود ندارند."
        );
      }

      const productMap = new Map(
        products.map((product) => [product.id, product])
      );

      const normalizedItems: {
        id: number;
        name: string;
        price: number;
        image: string | null;
        category: string;
        quantity: number;
      }[] = [];

      let subtotal = 0;

      for (const [productId, quantity] of requestedQuantities) {
        const product = productMap.get(productId);

        if (!product || !product.isActive) {
          throw new OrderValidationError(
            "یکی از محصولات انتخاب‌شده در حال حاضر قابل سفارش نیست."
          );
        }

        if (!Number.isSafeInteger(product.price) || product.price <= 0) {
          throw new OrderValidationError(
            `قیمت محصول ${product.name} معتبر نیست.`
          );
        }

        if (product.stock < quantity) {
          throw new OrderValidationError(
            `موجودی محصول ${product.name} کافی نیست.`
          );
        }

        const itemTotal = product.price * quantity;

        if (!Number.isSafeInteger(itemTotal)) {
          throw new OrderValidationError(
            "مبلغ سفارش بیش از حد مجاز است."
          );
        }

        subtotal += itemTotal;

        if (!Number.isSafeInteger(subtotal)) {
          throw new OrderValidationError("مبلغ سفارش معتبر نیست.");
        }

        normalizedItems.push({
          id: product.id,
          name: product.name,
          price: product.price,
          image: product.image,
          category: product.category,
          quantity,
        });
      }

      let couponDiscount = 0;
      let validatedCouponCode: string | null = null;

      if (couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: couponCode },
        });

        if (
          !coupon ||
          !coupon.isActive ||
          !Number.isInteger(coupon.discountPercent) ||
          coupon.discountPercent < 1 ||
          coupon.discountPercent > 100
        ) {
          throw new OrderValidationError(
            "کد تخفیف نامعتبر یا غیرفعال است."
          );
        }

        couponDiscount = Math.floor(
          (subtotal * coupon.discountPercent) / 100
        );

        validatedCouponCode = coupon.code;
      }

      const amountAfterCoupon = subtotal - couponDiscount;
      const maxUsablePoints = Math.floor(amountAfterCoupon / 1000);

      if (requestedPoints > maxUsablePoints) {
        throw new OrderValidationError(
          "تعداد امتیاز انتخاب‌شده بیشتر از حد مجاز است."
        );
      }

      let pointsDiscount = 0;

      if (requestedPoints > 0 && authenticatedUserId) {
        const pointsUpdate = await tx.user.updateMany({
          where: {
            id: authenticatedUserId,
            points: { gte: requestedPoints },
          },
          data: {
            points: { decrement: requestedPoints },
          },
        });

        if (pointsUpdate.count !== 1) {
          throw new OrderValidationError(
            "امتیاز کافی برای استفاده از این سفارش ندارید."
          );
        }

        pointsDiscount = requestedPoints * 1000;
      }

      const finalTotal =
        subtotal - couponDiscount - pointsDiscount;

      if (!Number.isSafeInteger(finalTotal) || finalTotal < 0) {
        throw new OrderValidationError(
          "مبلغ نهایی سفارش معتبر نیست."
        );
      }

      for (const [productId, quantity] of requestedQuantities) {
        const product = productMap.get(productId)!;

        const updated = await tx.product.updateMany({
          where: {
            id: productId,
            isActive: true,
            stock: { gte: quantity },
          },
          data: {
            stock: { decrement: quantity },
          },
        });

        if (updated.count !== 1) {
          throw new OrderValidationError(
            `موجودی محصول ${product.name} تغییر کرده است. لطفاً دوباره تلاش کنید.`
          );
        }

        await tx.inventoryLog.create({
          data: {
            productId,
            changeAmount: -quantity,
            type: "ORDER",
            note:
              paymentMethod === "ONLINE"
                ? "رزرو موجودی بابت سفارش آنلاین"
                : "خروج کالا بابت سفارش پرداخت در محل",
          },
        });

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

      return tx.order.create({
        data: {
          customerName,
          phone,
          address,
          total: finalTotal,
          items: normalizedItems as Prisma.InputJsonArray,
          userId: authenticatedUserId,
          lat: latitude,
          lng: longitude,
          discountAmount: couponDiscount + pointsDiscount,
          couponCode: validatedCouponCode,
          customerNotes: customerNotes || null,
          status: "جدید",
          paymentMethod,
          paymentStatus:
            paymentMethod === "ONLINE" ? "PENDING" : "UNPAID",
          pointsUsed: requestedPoints,
          pointsApplied: requestedPoints > 0,
          stockReserved: paymentMethod === "ONLINE",
          reservationExpiresAt,
          paymentTokenHash,
        },
      });
    });

    // هش محرمانه هرگز به مرورگر ارسال نمی‌شود.
    const {
      paymentTokenHash: storedHash,
      ...safeOrder
    } = newOrder;

    void storedHash;

    return NextResponse.json(
      {
        ...safeOrder,
        paymentToken,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (error instanceof OrderValidationError) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    console.error("CREATE ORDER ERROR:", error);

    return NextResponse.json(
      { error: "خطای داخلی در ثبت سفارش رخ داد." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "برای مشاهده سفارش‌ها باید وارد شوید." },
        { status: 401 }
      );
    }

    const isStaff = ["ADMIN", "STAFF"].includes(session.user.role);

    const orders = await prisma.order.findMany({
      where: isStaff ? undefined : { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    });

    // حذف هش توکن پرداخت از تمام سفارش‌های برگشتی
    const safeOrders = orders.map((order) => {
      const {
        paymentTokenHash,
        ...safeOrder
      } = order;

      void paymentTokenHash;

      return safeOrder;
    });

    return NextResponse.json(safeOrders, { status: 200 });
  } catch (error) {
    console.error("GET ORDERS ERROR:", error);

    return NextResponse.json(
      { error: "خطا در دریافت سفارش‌ها." },
      { status: 500 }
    );
  }
}