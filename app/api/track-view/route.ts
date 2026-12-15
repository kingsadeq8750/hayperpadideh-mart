
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const productId = Number(body.productId);

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0
    ) {
      return NextResponse.json(
        { error: "شناسه محصول نامعتبر است" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "محصول یافت نشد" },
        { status: 404 }
      );
    }

    await prisma.productView.create({
      data: { productId },
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error("Track View Error:", error);

    return NextResponse.json(
      { error: "خطا در ثبت بازدید" },
      { status: 500 }
    );
  }
}
