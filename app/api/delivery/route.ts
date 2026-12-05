import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId } = body;

    const order = await prisma.order.findUnique({ where: { id: Number(orderId) } });
    if (!order) return NextResponse.json({ error: "سفارش یافت نشد" }, { status: 404 });
    if (!order.lat || !order.lng) return NextResponse.json({ error: "مختصات مشتری در سیستم ثبت نشده است." }, { status: 400 });
    if (!order.address.includes("تهران")) return NextResponse.json({ error: "سرویس پیک فقط برای تهران است." }, { status: 400 });

    // لوکیشن مبدا (فروشگاه شما) - از فایل .env خوانده می‌شود
    const originLat = Number(process.env.STORE_LAT) || 35.7000;
    const originLng = Number(process.env.STORE_LNG) || 51.4000;
    
    // لوکیشن مقصد (مشتری) - از دیتابیس خوانده می‌شود
    const destinationLat = order.lat;
    const destinationLng = order.lng;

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
      return NextResponse.json({ error: alopeykData.message || "خطا در ثبت درخواست پیک" }, { status: alopeykRes.status });
    }

    const trackingCode = alopeykData.object?.tracking_code || alopeykData.object?.id;
    
    await prisma.order.update({
      where: { id: order.id },
      data: { trackingCode: String(trackingCode), status: "ارسال شده" },
    });

    return NextResponse.json({ success: true, trackingCode });

  } catch (error) {
    return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}
