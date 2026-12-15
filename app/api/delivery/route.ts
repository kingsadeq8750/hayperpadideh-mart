
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function POST(request: Request) {
  let claimedOrderId: number | null = null;

  try {
    // ۱. احراز هویت و بررسی نقش
    const session = await auth();

    if (
      !session?.user?.id ||
      !["ADMIN", "STAFF"].includes(session.user.role)
    ) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    // ۲. بررسی شناسه سفارش
    const body = await request.json();
    const orderId = Number(body.orderId);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "شناسه سفارش نامعتبر است." },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json(
        { error: "سفارش یافت نشد." },
        { status: 404 }
      );
    }

    // ۳. فقط سفارش آماده‌سازی‌شده قابل ارسال است
    if (order.status !== "در حال آماده‌سازی") {
      return NextResponse.json(
        {
          error:
            "فقط سفارش‌های در حال آماده‌سازی قابل ارسال به الوپیک هستند."
        },
        { status: 400 }
      );
    }

    // ۴. بررسی مختصات مقصد
    const destinationLat = Number(order.lat);
    const destinationLng = Number(order.lng);

    if (
      order.lat === null ||
      order.lat === undefined ||
      order.lng === null ||
      order.lng === undefined ||
      !Number.isFinite(destinationLat) ||
      !Number.isFinite(destinationLng)
    ) {
      return NextResponse.json(
        { error: "مختصات معتبر مشتری ثبت نشده است." },
        { status: 400 }
      );
    }

    // ۵. کنترل محدوده مجاز تهران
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

    // ۶. جلوگیری از درخواست تکراری و هم‌زمان
    const claim = await prisma.order.updateMany({
      where: {
        id: orderId,
        status: "در حال آماده‌سازی",
        trackingCode: null,
      },
      data: {
        status: "در حال ثبت پیک",
      },
    });

    if (claim.count !== 1) {
      return NextResponse.json(
        {
          error:
            "این سفارش قبلاً برای ارسال ثبت شده یا وضعیت آن تغییر کرده است."
        },
        { status: 409 }
      );
    }

    claimedOrderId = orderId;

    // ۷. بررسی تنظیمات الوپیک
    if (!process.env.ALOPEYK_TOKEN) {
      throw new Error("توکن الوپیک در تنظیمات سرور ثبت نشده است.");
    }

    const originLat = Number(process.env.STORE_LAT);
    const originLng = Number(process.env.STORE_LNG);

    if (
      !Number.isFinite(originLat) ||
      !Number.isFinite(originLng)
    ) {
      throw new Error("مختصات فروشگاه در تنظیمات سرور معتبر نیست.");
    }

    // ۸. ارسال درخواست به محیط آزمایشی الوپیک
    const alopeykRes = await fetch(
      "https://sandbox-api.alopeyk.com/api/v2/orders",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.ALOPEYK_TOKEN}`,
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
        signal: AbortSignal.timeout(20000),
      }
    );

    const alopeykData = await alopeykRes.json();

    if (!alopeykRes.ok) {
      throw new Error(
        alopeykData.message || "ثبت درخواست پیک ناموفق بود."
      );
    }

    const trackingCode =
      alopeykData.object?.tracking_code ||
      alopeykData.object?.id;

    if (
      trackingCode === null ||
      trackingCode === undefined ||
      String(trackingCode).trim() === ""
    ) {
      throw new Error("کد رهگیری از الوپیک دریافت نشد.");
    }

    // ۹. ثبت کد رهگیری و تغییر وضعیت سفارش
    const updated = await prisma.order.updateMany({
      where: {
        id: orderId,
        status: "در حال ثبت پیک",
      },
      data: {
        trackingCode: String(trackingCode),
        status: "ارسال شده",
      },
    });

    if (updated.count !== 1) {
      throw new Error("ثبت نهایی وضعیت سفارش ناموفق بود.");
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
    console.error("ALOPEYK DELIVERY ERROR:", error);

    // بازگرداندن سفارش به وضعیت آماده‌سازی در صورت شکست
    if (claimedOrderId !== null) {
      try {
        await prisma.order.updateMany({
          where: {
            id: claimedOrderId,
            status: "در حال ثبت پیک",
          },
          data: {
            status: "در حال آماده‌سازی",
          },
        });
      } catch (rollbackError) {
        console.error("DELIVERY ROLLBACK ERROR:", rollbackError);
      }
    }

    const message =
      error instanceof Error
        ? error.message
        : "خطای داخلی سرور";

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
