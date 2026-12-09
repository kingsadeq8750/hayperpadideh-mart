import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { customerName, phone, address, total, items, userId, lat, lng, discountAmount, couponCode, customerNotes } = body;

    const newOrder = await prisma.order.create({
      data: { 
        customerName, 
        phone, 
        address, 
        total: Number(total), 
        items, 
        userId: userId || null,
        lat: lat ? Number(lat) : null,
        lng: lng ? Number(lng) : null,
        discountAmount: discountAmount ? Number(discountAmount) : 0,
        couponCode: couponCode || null,
        customerNotes: customerNotes || null,
        status: "جدید", // این خط باعث می‌شود سفارش اول در تب جدید بیاید
      },
    });

    return NextResponse.json(newOrder, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در ثبت سفارش" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(orders, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در دریافت سفارشات" }, { status: 500 });
  }
}