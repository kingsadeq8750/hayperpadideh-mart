
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

const MAX_STOCK = 1_000_000_000;
const MAX_RESTOCK_AMOUNT = 1_000_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function isAdmin() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) return false;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  return user?.role === "ADMIN";
}

export async function POST(req: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات ارسالی نامعتبر است" },
        { status: 400 }
      );
    }

    if (!isRecord(body)) {
      return NextResponse.json(
        { error: "ساختار اطلاعات نامعتبر است" },
        { status: 400 }
      );
    }

    if (
      Object.keys(body).some(
        (key) => !["productId", "amount", "note"].includes(key)
      )
    ) {
      return NextResponse.json(
        { error: "فیلد غیرمجاز ارسال شده است" },
        { status: 400 }
      );
    }

    const { productId, amount } = body;

    if (
      typeof productId !== "number" ||
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      typeof amount !== "number" ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      amount > MAX_RESTOCK_AMOUNT
    ) {
      return NextResponse.json(
        { error: "شناسه محصول یا مقدار شارژ نامعتبر است" },
        { status: 400 }
      );
    }

    let note = "شارژ مجدد انبار";

    if (body.note !== undefined) {
      if (
        typeof body.note !== "string" ||
        body.note.length > 500
      ) {
        return NextResponse.json(
          { error: "توضیحات باید حداکثر ۵۰۰ کاراکتر باشد" },
          { status: 400 }
        );
      }

      note = body.note.trim() || note;
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.product.updateMany({
        where: {
          id: productId,
          stock: { lte: MAX_STOCK - amount },
        },
        data: {
          stock: { increment: amount },
          isActive: true,
        },
      });

      if (updated.count !== 1) {
        const exists = await tx.product.findUnique({
          where: { id: productId },
          select: { id: true },
        });

        if (!exists) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        throw new Error("STOCK_LIMIT_EXCEEDED");
      }

      const product = await tx.product.findUniqueOrThrow({
        where: { id: productId },
        select: {
          id: true,
          name: true,
          stock: true,
          isActive: true,
        },
      });

      const inventoryLog = await tx.inventoryLog.create({
        data: {
          productId,
          changeAmount: amount,
          type: "RESTOCK",
          note,
        },
      });

      return { product, inventoryLog };
    });

    return NextResponse.json(
      {
        success: true,
        message: "موجودی محصول با موفقیت افزایش یافت",
        product: result.product,
        inventoryLog: result.inventoryLog,
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      return NextResponse.json(
        { error: "محصول موردنظر پیدا نشد" },
        { status: 404 }
      );
    }

    if (error instanceof Error && error.message === "STOCK_LIMIT_EXCEEDED") {
      return NextResponse.json(
        { error: "موجودی از سقف مجاز بیشتر می‌شود" },
        { status: 409 }
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { error: "محصول موردنظر پیدا نشد" },
        { status: 404 }
      );
    }

    console.error("INVENTORY RESTOCK ERROR");

    return NextResponse.json(
      { error: "خطا در شارژ انبار" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    if (!(await isAdmin())) {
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

    return NextResponse.json(
      { products, logs },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    console.error("INVENTORY GET ERROR");

    return NextResponse.json(
      { error: "خطا در دریافت اطلاعات انبار" },
      { status: 500 }
    );
  }
}
