import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "شما اجازه دسترسی ندارید." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const productId = Number(body.productId);
    const amount = Number(body.amount);
    const note =
      typeof body.note === "string"
        ? body.note.trim().slice(0, 500)
        : "افزایش موجودی انبار";

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      !Number.isInteger(amount) ||
      amount <= 0
    ) {
      return NextResponse.json(
        { error: "شناسه کالا یا تعداد واردشده معتبر نیست." },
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

      const log = await tx.inventoryLog.create({
        data: {
          productId,
          changeAmount: amount,
          type: "RESTOCK",
          note: note || "افزایش موجودی انبار",
        },
      });

      return { product, log };
    });

    return NextResponse.json(
      {
        success: true,
        message: "موجودی کالا با موفقیت افزایش یافت.",
        product: result.product,
        log: result.log,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Inventory Restock Error:", error);

    return NextResponse.json(
      { error: "خطا در افزایش موجودی کالا." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "شما اجازه دسترسی ندارید." },
        { status: 403 }
      );
    }

    const products = await prisma.product.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        stock: true,
        isActive: true,
        price: true,
      },
    });

    const logs = await prisma.inventoryLog.findMany({
      take: 100,
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: { name: true },
        },
      },
    });

    return NextResponse.json({ products, logs });
  } catch (error) {
    console.error("Inventory GET Error:", error);

    return NextResponse.json(
      { error: "خطا در دریافت اطلاعات انبار." },
      { status: 500 }
    );
  }
}
