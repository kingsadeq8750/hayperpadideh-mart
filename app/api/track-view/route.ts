import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

const responseHeaders = {
  "Cache-Control": "no-store, private",
};

export async function POST(req: Request) {
  try {
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "درخواست نامعتبر است" },
        { status: 400, headers: responseHeaders }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی نامعتبر است" },
        { status: 400, headers: responseHeaders }
      );
    }

    const productId = Number(
      (body as { productId?: unknown }).productId
    );

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0
    ) {
      return NextResponse.json(
        { error: "شناسه محصول نامعتبر است" },
        { status: 400, headers: responseHeaders }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "محصول یافت نشد" },
        { status: 404, headers: responseHeaders }
      );
    }

    await prisma.productView.create({
      data: { productId },
    });

    return NextResponse.json(
      { success: true },
      { headers: responseHeaders }
    );
  } catch {
    return NextResponse.json(
      { error: "خطا در ثبت بازدید" },
      { status: 500, headers: responseHeaders }
    );
  }
}