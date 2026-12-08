import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updatedOrder = await prisma.order.update({
      where: { id: Number(id) },
      data: { 
        status: body.status, 
        preparationTime: body.preparationTime !== undefined ? body.preparationTime : undefined,
        trackingCode: body.trackingCode !== undefined ? body.trackingCode : undefined,
      },
    });

    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در بروزرسانی" }, { status: 500 });
  }
}