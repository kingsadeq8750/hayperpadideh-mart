import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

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

    return NextResponse.json(newOrder, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در ثبت سفارش" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, status, trackingCode } = body;
    const updatedOrder = await prisma.order.update({
      where: { id: Number(id) },
      data: { status, trackingCode: trackingCode !== undefined ? trackingCode : undefined },
    });
    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در بروزرسانی" }, { status: 500 });
  }
}
