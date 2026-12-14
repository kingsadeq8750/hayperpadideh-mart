
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";
import { logAction } from "../../../../lib/logger";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function validId(id: string) {
  const value = Number(id);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNotFound(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

// دریافت اطلاعات محصول برای چاپ لیبل
export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
    const session = await auth();

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const productId = validId(id);

    if (!productId) {
      return NextResponse.json(
        { error: "شناسه محصول نامعتبر است" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        price: true,
        category: true,
        image: true,
        isActive: true,
        stock: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "محصول پیدا نشد" },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("GET PRODUCT ERROR:", error);

    return NextResponse.json(
      { error: "خطا در دریافت اطلاعات محصول" },
      { status: 500 }
    );
  }
}

// ویرایش محصول
export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  try {
    const session = await auth();

    if (
      !session?.user?.id ||
      !["ADMIN", "STAFF"].includes(session.user.role)
    ) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const productId = validId(id);

    if (!productId) {
      return NextResponse.json(
        { error: "شناسه محصول نامعتبر است" },
        { status: 400 }
      );
    }

    let rawBody: unknown;

    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست" },
        { status: 400 }
      );
    }

    if (!isRecord(rawBody)) {
      return NextResponse.json(
        { error: "ساختار اطلاعات نامعتبر است" },
        { status: 400 }
      );
    }

    const allowedFields = [
      "isActive",
      "name",
      "price",
      "stock",
      "description",
      "category",
      "image",
    ];

    if (Object.keys(rawBody).some(
      (key) => !allowedFields.includes(key)
    )) {
      return NextResponse.json(
        { error: "فیلد غیرمجاز ارسال شده است" },
        { status: 400 }
      );
    }

    if (session.user.role === "STAFF") {
      if (
        Object.keys(rawBody).length !== 1 ||
        typeof rawBody.isActive !== "boolean"
      ) {
        return NextResponse.json(
          { error: "کارمندان فقط مجاز به تغییر وضعیت محصول هستند" },
          { status: 403 }
        );
      }
    }

    const data: Prisma.ProductUpdateInput = {};

    if ("isActive" in rawBody) {
      if (typeof rawBody.isActive !== "boolean") {
        return NextResponse.json(
          { error: "وضعیت محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.isActive = rawBody.isActive;
    }

    if ("name" in rawBody) {
      if (typeof rawBody.name !== "string" || !rawBody.name.trim()) {
        return NextResponse.json(
          { error: "نام محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.name = rawBody.name.trim();
    }

    if ("price" in rawBody) {
      if (
        typeof rawBody.price !== "number" ||
        !Number.isSafeInteger(rawBody.price) ||
        rawBody.price < 0
      ) {
        return NextResponse.json(
          { error: "قیمت محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.price = rawBody.price;
    }

    if ("stock" in rawBody) {
      if (
        typeof rawBody.stock !== "number" ||
        !Number.isSafeInteger(rawBody.stock) ||
        rawBody.stock < 0
      ) {
        return NextResponse.json(
          { error: "موجودی محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.stock = rawBody.stock;
    }

    if ("description" in rawBody) {
      if (
        rawBody.description !== null &&
        typeof rawBody.description !== "string"
      ) {
        return NextResponse.json(
          { error: "توضیحات محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.description = rawBody.description;
    }

    if ("category" in rawBody) {
      if (typeof rawBody.category !== "string") {
        return NextResponse.json(
          { error: "دسته‌بندی نامعتبر است" },
          { status: 400 }
        );
      }
      data.category = rawBody.category;
    }

    if ("image" in rawBody) {
      if (
        rawBody.image !== null &&
        typeof rawBody.image !== "string"
      ) {
        return NextResponse.json(
          { error: "آدرس تصویر نامعتبر است" },
          { status: 400 }
        );
      }
      data.image = rawBody.image;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "هیچ تغییری ارسال نشده است" },
        { status: 400 }
      );
    }

    const oldProduct = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!oldProduct) {
      return NextResponse.json(
        { error: "محصول پیدا نشد" },
        { status: 404 }
      );
    }

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data,
    });

    const changes: string[] = [];

    for (const key of Object.keys(data) as Array<keyof typeof data>) {
      const oldValue = oldProduct[key as keyof typeof oldProduct];
      const newValue = updatedProduct[key as keyof typeof updatedProduct];

      if (oldValue !== newValue) {
        changes.push(
          `${String(key)}: "${String(oldValue)}" به "${String(newValue)}"`
        );
      }
    }

    if (changes.length > 0) {
      await logAction(
        session.user.id,
        "ویرایش محصول",
        `محصول "${updatedProduct.name}" (کد: ${productId})؛ تغییرات: ${changes.join(" | ")}`
      );
    }

    return NextResponse.json(updatedProduct);

  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json(
        { error: "محصول پیدا نشد" },
        { status: 404 }
      );
    }

    console.error("PATCH PRODUCT ERROR:", error);

    return NextResponse.json(
      { error: "خطا در ویرایش محصول" },
      { status: 500 }
    );
  }
}

// حذف محصول فقط توسط مدیر ارشد
export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  try {
    const session = await auth();

    if (
      !session?.user?.id ||
      session.user.role !== "ADMIN"
    ) {
      return NextResponse.json(
        { error: "فقط مدیر ارشد می‌تواند محصول را حذف کند" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const productId = validId(id);

    if (!productId) {
      return NextResponse.json(
        { error: "شناسه محصول نامعتبر است" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "محصول پیدا نشد" },
        { status: 404 }
      );
    }

    await prisma.product.delete({
      where: { id: productId },
    });

    await logAction(
      session.user.id,
      "حذف محصول",
      `محصول "${product.name}" (کد: ${productId}) توسط مدیر حذف شد.`
    );

    return NextResponse.json({ success: true });

  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json(
        { error: "محصول پیدا نشد" },
        { status: 404 }
      );
    }

    console.error("DELETE PRODUCT ERROR:", error);

    return NextResponse.json(
      { error: "خطا در حذف محصول" },
      { status: 500 }
    );
  }
}