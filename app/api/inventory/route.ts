import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function POST(req: Request) {
  try {
    const session = await auth();

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const productId = Number(body.productId);
    const amount = Number(body.amount);

    const note =
      typeof body.note === "string"
        ? body.note.trim().slice(0, 500)
        : "شارژ مجدد انبار";

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(amount) ||
      amount <= 0
    ) {
      return NextResponse.json(
        { error: "شناسه محصول یا مقدار موجودی نامعتبر است." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.update({
        where: { id: productId },
        data: {
          stock: { increment: amount },
          isActive: true,
        },
      });

      const inventoryLog = await tx.inventoryLog.create({
        data: {
          productId,
          changeAmount: amount,
          type: "RESTOCK",
          note: note || "شارژ مجدد انبار",
        },
      });

      return { product, inventoryLog };
    });

    return NextResponse.json({
      success: true,
      message: "موجودی محصول با موفقیت افزایش یافت.",
      product: {
        id: result.product.id,
        name: result.product.name,
        stock: result.product.stock,
        isActive: result.product.isActive,
      },
      inventoryLog: result.inventoryLog,
    });
  } catch (error: unknown) {
    console.error("Inventory Restock Error:", error);

    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { error: "محصول موردنظر پیدا نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { error: "خطا در شارژ انبار." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await auth();

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const [products, logs] = await Promise.all([
      prisma.product.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          stock: true,
          isActive: true,
          price: true,
        },
      }),

      prisma.inventoryLog.findMany({
        take: 100,
        orderBy: { createdAt: "desc" },
        include: {
          product: {
            select: { name: true },
          },
        },
      }),
    ]);

    return NextResponse.json({ products, logs });
  } catch (error) {
    console.error("Inventory GET Error:", error);

    return NextResponse.json(
      { error: "خطا در دریافت اطلاعات انبار." },
      { status: 500 }
    );
  }
}
