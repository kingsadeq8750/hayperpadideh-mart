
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

function validText(value: unknown, min: number, max: number): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= min &&
    value.trim().length <= max
  );
}

async function getCurrentUser() {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });

  if (!user || !["ADMIN", "STAFF"].includes(user.role)) {
    return null;
  }

  return user;
}

// دریافت اطلاعات محصول برای چاپ لیبل؛ فقط ADMIN
export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "لطفاً وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (user?.role !== "ADMIN") {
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

    return NextResponse.json(product, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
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
    const user = await getCurrentUser();

    if (!user) {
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

    let body: unknown;

    try {
      body = await request.json();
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

    const allowedFields = [
      "isActive",
      "name",
      "price",
      "stock",
      "description",
      "category",
      "image",
    ];

    const keys = Object.keys(body);

    if (
      keys.length === 0 ||
      keys.some((key) => !allowedFields.includes(key))
    ) {
      return NextResponse.json(
        { error: "فیلدهای ارسالی نامعتبر هستند" },
        { status: 400 }
      );
    }

    // STAFF فقط اجازه تغییر وضعیت فعال/غیرفعال را دارد
    if (user.role === "STAFF") {
      if (
        keys.length !== 1 ||
        typeof body.isActive !== "boolean"
      ) {
        return NextResponse.json(
          { error: "کارمندان فقط مجاز به تغییر وضعیت محصول هستند" },
          { status: 403 }
        );
      }
    }

    const data: Prisma.ProductUpdateInput = {};

    if ("isActive" in body) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { error: "وضعیت محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.isActive = body.isActive;
    }

    if ("name" in body) {
      if (!validText(body.name, 1, 200)) {
        return NextResponse.json(
          { error: "نام محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.name = body.name.trim();
    }

    if ("price" in body) {
      if (
        typeof body.price !== "number" ||
        !Number.isSafeInteger(body.price) ||
        body.price <= 0
      ) {
        return NextResponse.json(
          { error: "قیمت محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.price = body.price;
    }

    if ("stock" in body) {
      if (
        typeof body.stock !== "number" ||
        !Number.isSafeInteger(body.stock) ||
        body.stock < 0 ||
        body.stock > 1000000000
      ) {
        return NextResponse.json(
          { error: "موجودی محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.stock = body.stock;
    }

    if ("description" in body) {
      if (
        body.description !== null &&
        (typeof body.description !== "string" ||
          body.description.length > 5000)
      ) {
        return NextResponse.json(
          { error: "توضیحات محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.description = body.description;
    }

    if ("category" in body) {
      if (!validText(body.category, 1, 100)) {
        return NextResponse.json(
          { error: "دسته‌بندی محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.category = body.category.trim();
    }

    if ("image" in body) {
      if (
        body.image !== null &&
        (typeof body.image !== "string" || body.image.length > 2048)
      ) {
        return NextResponse.json(
          { error: "آدرس تصویر نامعتبر است" },
          { status: 400 }
        );
      }
      data.image = body.image;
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

    try {
      const changes: string[] = [];

      for (const key of Object.keys(data) as Array<keyof typeof data>) {
        const oldValue = oldProduct[key as keyof typeof oldProduct];
        const newValue = updatedProduct[key as keyof typeof updatedProduct];

        if (oldValue !== newValue) {
          changes.push(
            `${String(key)} تغییر کرد`
          );
        }
      }

      if (changes.length > 0) {
        await logAction(
          user.id,
          "ویرایش محصول",
          `محصول "${updatedProduct.name}" (کد: ${productId})؛ ${changes.join(" | ")}`
        );
      }
    } catch {
      console.error("PRODUCT UPDATE LOG FAILED");
    }

    return NextResponse.json(updatedProduct, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json(
        { error: "محصول پیدا نشد" },
        { status: 404 }
      );
    }

    console.error("PATCH PRODUCT ERROR");

    return NextResponse.json(
      { error: "خطا در ویرایش محصول" },
      { status: 500 }
    );
  }
}

// حذف امن: غیرفعال‌سازی به‌جای حذف فیزیکی
export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "لطفاً وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, role: true },
    });

    if (user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "فقط مدیر مجاز به حذف محصول است" },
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
      select: { id: true, name: true, isActive: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "محصول پیدا نشد" },
        { status: 404 }
      );
    }

    if (product.isActive) {
      await prisma.product.update({
        where: { id: productId },
        data: { isActive: false },
      });

      try {
        await logAction(
          user.id,
          "غیرفعال‌سازی محصول",
          `محصول "${product.name}" (کد: ${productId}) غیرفعال شد.`
        );
      } catch {
        console.error("PRODUCT DEACTIVATION LOG FAILED");
      }
    }

    return NextResponse.json(
      {
        success: true,
        deactivated: true,
        message: "محصول غیرفعال شد و سوابق آن حفظ شدند",
      },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json(
        { error: "محصول پیدا نشد" },
        { status: 404 }
      );
    }

    console.error("DELETE PRODUCT ERROR");

    return NextResponse.json(
      { error: "خطا در غیرفعال‌سازی محصول" },
      { status: 500 }
    );
  }
}
