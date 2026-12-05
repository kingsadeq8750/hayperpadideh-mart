import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId } = body;

    // ۱. پیدا کردن سفارش در دیتابیس
    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
    if (!order) return NextResponse.json({ error: "سفارش یافت نشد" }, { status: 404 });

    // بررسی اینکه آیا مشتری تهرانی است یا خیر
    if (!order.address.includes("تهران")) {
      return NextResponse.json({ error: "سرویس پیک فقط برای مشتریان تهران فعال است." }, { status: 400 });
    }

    // ۲. مختصات مبدا (فروشگاه شما) و مقصد (فعلاً یک مختصات تستی در تهران)
    const originLat = 35.7000;
    const originLng = 51.4000;
    const destinationLat = 35.7300; // مختصات تستی
    const destinationLng = 51.4200; // مختصات تستی

    // ۳. ارسال درخواست به الوپیک
    // (برای تست از سندباکس استفاده می‌کنیم. برای اجرای واقعی، آدرس را به api.alopeyk.com تغییر دهید)
    const alopeykRes = await fetch("https://sandbox-api.alopeyk.com/api/v2/orders", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.ALOPEYK_TOKEN}`,
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({
        transport_type: "motorbike",
        addresses: [
          { type: "origin", lat: originLat, lng: originLng },
          { type: "destination", lat: destinationLat, lng: destinationLng }
        ],
        has_return: false,
        cashed: false,
      }),
    });

    const alopeykData = await alopeykRes.json();

    if (!alopeykRes.ok) {
      console.error("Alopeyk Error:", alopeykData);
      return NextResponse.json({ error: alopeykData.message || "خطا در ثبت درخواست پیک" }, { status: alopeykRes.status });
    }

    // ۴. ذخیره کد رهگیری الوپیک در دیتابیس
    const trackingCode = alopeykData.object?.tracking_code || alopeykData.object?.id;
    
    await prisma.order.update({
      where: { id: order.id },
      data: { 
        trackingCode: String(trackingCode),
        status: "ارسال شده" // وضعیت سفارش را به ارسال شده تغییر میدهیم
      },
    });

    return NextResponse.json({ success: true, trackingCode });

  } catch (error) {
    console.error("Delivery API Error:", error);
    return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}
