import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function POST(req: Request) {
  try {
    // ۱. بررسی دسترسی مدیر
    const session = await auth();

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    // ۲. دریافت اطلاعات درخواست
    const body = await req.json();

    const productId = Number(body.productId);
    const amount = Number(body.amount);
    const note =
      typeof body.note === "string" && body.note.trim()
        ? body.note.trim()
        : "شارژ مجدد انبار";

    // ۳. اعتبارسنجی اطلاعات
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

    // ۴. افزایش موجودی و ثبت تاریخچه در یک تراکنش
    const result = await prisma.$transaction(async (tx) => {

      const product = await tx.product.update({
        where: {
          id: productId,
        },
        data: {
          stock: {
            increment: amount,
          },
          isActive: true,
        },
      });

      // ثبت سابقه ورود کالا
      const inventoryLog = await tx.inventoryLog.create({
        data: {
          productId: productId,
          changeAmount: amount,
          type: "RESTOCK",
          note: note,
        },
      });

      return {
        product,
        inventoryLog,
      };
    });

    // ۵. پاسخ موفق
    return NextResponse.json(
      {
        success: true,
        message: "موجودی محصول با موفقیت افزایش یافت.",
        product: {
          id: result.product.id,
          name: result.product.name,
          stock: result.product.stock,
          isActive: result.product.isActive,
        },
        inventoryLog: result.inventoryLog,
      },
      { status: 200 }
    );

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