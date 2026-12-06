import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { isActive } = body;

    const updatedProduct = await prisma.product.update({
      where: { id: Number(id) },
      data: { isActive },
    });

    return NextResponse.json(updatedProduct, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در تغییر وضعیت" }, { status: 500 });
  }
}
