import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { customerName, phone, address, total, items } = body;

    if (!customerName || !phone || !address || !items) {
      return NextResponse.json({ error: "اطلاعات ناقص است" }, { status: 400 });
    }

    const newOrder = await prisma.order.create({
      data: {
        customerName,
        phone,
        address,
        total: Number(total),
        items: items, // ذخیره آرایه محصولات به صورت JSON
        status: "در حال بررسی",
      },
    });

    return NextResponse.json(newOrder, { status: 201 });
  } catch (error) {
    console.error("Order error:", error);
    return NextResponse.json({ error: "خطا در ثبت سفارش" }, { status: 500 });
  }
}
