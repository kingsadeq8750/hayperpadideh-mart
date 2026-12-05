import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { sendSms } from "../../../lib/sms";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { customerName, phone, address, total, items, userId, lat, lng, discountAmount, couponCode } = body;

    const newOrder = await prisma.order.create({
      data: { 
        customerName, phone, address, total: Number(total), items, 
        userId: userId || null,
        lat: lat ? Number(lat) : null,
        lng: lng ? Number(lng) : null,
        discountAmount: discountAmount ? Number(discountAmount) : 0,
        couponCode: couponCode || null
      },
    });

    // ارسال پیامک ثبت سفارش
    await sendSms(phone, `سفارش شما با کد ${newOrder.id} با موفقیت ثبت شد. هایپر پدیده`);

    return NextResponse.json(newOrder, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در ثبت سفارش" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, status, trackingCode } = body;

    // ۱. وضعیت قبلی سفارش را می‌خوانیم
    const oldOrder = await prisma.order.findUnique({ where: { id: Number(id) } });
    if (!oldOrder) return NextResponse.json({ error: "سفارش یافت نشد" }, { status: 404 });

    // ۲. سفارش را آپدیت می‌کنیم
    const updatedOrder = await prisma.order.update({
      where: { id: Number(id) },
      data: { 
        status, 
        trackingCode: trackingCode !== undefined ? trackingCode : undefined 
      },
    });

    // ۳. اگر وضعیت تغییر کرده بود، به کاربر پیامک می‌فرستیم
    if (status !== oldOrder.status) {
      let smsMessage = "";
      
      if (status === "در حال آماده‌سازی") {
        smsMessage = `سفارش ${id} در حال آماده‌سازی است. هایپر پدیده`;
      } else if (status === "ارسال شده") {
        smsMessage = `سفارش ${id} ارسال شد. کد رهگیری: ${trackingCode || "ثبت نشده"}`;
      } else if (status === "تحویل داده شده") {
        smsMessage = `سفارش ${id} تحویل داده شد. از خرید شما سپاسگزاریم.`;
      } else if (status === "لغو شده") {
        smsMessage = `سفارش ${id} لغو شد. جهت اطلاعات بیشتر با پشتیبانی تماس بگیرید.`;
      }

      if (smsMessage) {
        await sendSms(oldOrder.phone, smsMessage);
      }
    }

    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در بروزرسانی" }, { status: 500 });
  }
}
