
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function POST(request: Request) {
  let claimedOrderId: number | null = null;
  let shouldRollbackClaim = true;

  try {
    // 1. احراز هویت
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    // بررسی نقش فعلی از دیتابیس
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (!currentUser || !["ADMIN", "STAFF"].includes(currentUser.role)) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    // 2. اعتبارسنجی ورودی
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "درخواست ارسال‌شده معتبر نیست." },
        { status: 400 }
      );
    }

    const orderId = Number(
      (body as { orderId?: unknown })?.orderId
    );

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "شناسه سفارش نامعتبر است." },
        { status: 400 }
      );
    }

    // 3. دریافت سفارش
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json(
        { error: "سفارش یافت نشد." },
        { status: 404 }
      );
    }

    if (order.status !== "در حال آماده‌سازی") {
      return NextResponse.json(
        { error: "فقط سفارش‌های در حال آماده‌سازی قابل ارسال هستند." },
        { status: 409 }
      );
    }

    // سفارش آنلاین باید قبلاً پرداخت شده باشد
    if (
      order.paymentMethod === "ONLINE" &&
      order.paymentStatus !== "PAID"
    ) {
      return NextResponse.json(
        { error: "سفارش آنلاین هنوز پرداخت نشده است." },
        { status: 409 }
      );
    }

    if (order.trackingCode) {
      return NextResponse.json(
        { error: "این سفارش قبلاً کد رهگیری دریافت کرده است." },
        { status: 409 }
      );
    }

    // 4. اعتبارسنجی مختصات مشتری
    const destinationLat = Number(order.lat);
    const destinationLng = Number(order.lng);

    if (
      order.lat === null ||
      order.lat === undefined ||
      order.lng === null ||
      order.lng === undefined ||
      !Number.isFinite(destinationLat) ||
      !Number.isFinite(destinationLng) ||
      destinationLat < -90 ||
      destinationLat > 90 ||
      destinationLng < -180 ||
      destinationLng > 180
    ) {
      return NextResponse.json(
        { error: "مختصات مقصد مشتری معتبر نیست." },
        { status: 400 }
      );
    }

    // 5. کنترل محدوده مجاز تهران
    const isInsideTehran =
      destinationLat >= 35.55 &&
      destinationLat <= 35.82 &&
      destinationLng >= 51.15 &&
      destinationLng <= 51.65;

    if (!isInsideTehran) {
      return NextResponse.json(
        { error: "سرویس ارسال فقط در محدوده مجاز تهران فعال است." },
        { status: 400 }
      );
    }

    // 6. بررسی تنظیمات سرور پیش از قفل سفارش
    const token = process.env.ALOPEYK_TOKEN?.trim();

    const originLat = Number(process.env.STORE_LAT);
    const originLng = Number(process.env.STORE_LNG);

    if (!token) {
      return NextResponse.json(
        { error: "تنظیمات سرویس ارسال روی سرور کامل نیست." },
        { status: 503 }
      );
    }

    if (
      !process.env.STORE_LAT ||
      !process.env.STORE_LNG ||
      !Number.isFinite(originLat) ||
      !Number.isFinite(originLng) ||
      originLat < -90 ||
      originLat > 90 ||
      originLng < -180 ||
      originLng > 180
    ) {
      return NextResponse.json(
        { error: "مختصات فروشگاه در تنظیمات سرور معتبر نیست." },
        { status: 503 }
      );
    }

    // 7. قفل اتمیک سفارش برای جلوگیری از درخواست هم‌زمان
    const claim = await prisma.order.updateMany({
      where: {
        id: orderId,
        status: "در حال آماده‌سازی",
        trackingCode: null,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
      },
      data: {
        status: "در حال ثبت پیک",
      },
    });

    if (claim.count !== 1) {
      return NextResponse.json(
        {
          error:
            "وضعیت سفارش تغییر کرده یا درخواست ارسال قبلاً ثبت شده است.",
        },
        { status: 409 }
      );
    }

    claimedOrderId = orderId;

    // از این نقطه به بعد ممکن است درخواست به الوپیک رسیده باشد.
    // در خطاهای نامشخص، سفارش را آزاد نمی‌کنیم.
    shouldRollbackClaim = false;

    // 8. ارسال درخواست به محیط آزمایشی الوپیک
    const alopeykRes = await fetch(
      "https://sandbox-api.alopeyk.com/api/v2/orders",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          transport_type: "motorbike",
          addresses: [
            {
              type: "origin",
              lat: originLat,
              lng: originLng,
            },
            {
              type: "destination",
              lat: destinationLat,
              lng: destinationLng,
            },
          ],
          has_return: false,
          cashed: false,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    // پاسخ صریح 4xx به معنی رد درخواست است.
    if (
      alopeykRes.status >= 400 &&
      alopeykRes.status < 500
    ) {
      shouldRollbackClaim = true;
      throw new Error("درخواست توسط سرویس الوپیک رد شد.");
    }

    // خطای 5xx یا پاسخ نامشخص را قطعی تلقی نمی‌کنیم.
    if (!alopeykRes.ok) {
      throw new Error("پاسخ سرویس الوپیک نامشخص است.");
    }

    let alopeykData: {
      object?: {
        tracking_code?: string | number;
        id?: string | number;
      };
    };

    try {
      alopeykData = await alopeykRes.json();
    } catch {
      throw new Error("پاسخ دریافتی از الوپیک قابل خواندن نیست.");
    }

    const trackingCode =
      alopeykData.object?.tracking_code ??
      alopeykData.object?.id;

    if (
      trackingCode === null ||
      trackingCode === undefined ||
      String(trackingCode).trim() === ""
    ) {
      throw new Error("کد رهگیری معتبر از الوپیک دریافت نشد.");
    }

    // 9. ثبت نهایی کد رهگیری
    const updated = await prisma.order.updateMany({
      where: {
        id: orderId,
        status: "در حال ثبت پیک",
        trackingCode: null,
      },
      data: {
        trackingCode: String(trackingCode),
        status: "ارسال شده",
      },
    });

    if (updated.count !== 1) {
      throw new Error("ثبت نهایی اطلاعات پیک ناموفق بود.");
    }

    claimedOrderId = null;

    return NextResponse.json(
      {
        success: true,
        trackingCode: String(trackingCode),
        message: "درخواست پیک با موفقیت ثبت شد.",
      },
      { status: 200 }
    );

  } catch (error) {
    // جزئیات خطا فقط در لاگ سرور ثبت می‌شود.
    console.error(
      "ALOPEYK DELIVERY ERROR:",
      error instanceof Error ? error.message : "Unknown error"
    );

    // فقط وقتی مطمئن هستیم درخواست به سرویس نرسیده
    // یا سرویس آن را صریحاً رد کرده، قفل را آزاد می‌کنیم.
    if (claimedOrderId !== null && shouldRollbackClaim) {
      try {
        await prisma.order.updateMany({
          where: {
            id: claimedOrderId,
            status: "در حال ثبت پیک",
            trackingCode: null,
          },
          data: {
            status: "در حال آماده‌سازی",
          },
        });
      } catch {
        console.error("DELIVERY ROLLBACK FAILED");
      }
    }

    if (!shouldRollbackClaim) {
      return NextResponse.json(
        {
          error:
            "نتیجه ثبت پیک مشخص نیست. برای جلوگیری از ثبت پیک تکراری، سفارش قفل شده است و باید وضعیت آن بررسی شود.",
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      { error: "ثبت درخواست پیک ناموفق بود." },
      { status: 502 }
    );
  }
}
