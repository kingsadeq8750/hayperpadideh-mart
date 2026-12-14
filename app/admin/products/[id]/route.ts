
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function getProductId(id: string) {
  const productId = Number(id);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return null;
  }

  return productId;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseInteger(value: unknown): number | null {
  if (
    typeof value !== "number" &&
    !(typeof value === "string" && value.trim() !== "")
  ) {
    return null;
  }

  const parsed = Number(value);

  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

// دریافت اطلاعات محصول برای صفحه QR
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
    const productId = getProductId(id);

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
    const role = session?.user?.role;

    if (!role || !["ADMIN", "STAFF"].includes(role)) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const productId = getProductId(id);

    if (!productId) {
      return NextResponse.json(
        { error: "شناسه محصول نامعتبر است" },
        { status: 400 }
      );
    }

    const body: unknown = await request.json();

    if (!isRecord(body)) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی نامعتبر است" },
        { status: 400 }
      );
    }

    const keys = Object.keys(body);

    if (keys.length === 0) {
      return NextResponse.json(
        { error: "هیچ اطلاعاتی برای ویرایش ارسال نشده است" },
        { status: 400 }
      );
    }

    const allowedFields = [
      "name",
      "description",
      "price",
      "category",
      "image",
      "stock",
      "isActive",
    ];

    if (keys.some((key) => !allowedFields.includes(key))) {
      return NextResponse.json(
        { error: "فیلد غیرمجاز ارسال شده است" },
        { status: 400 }
      );
    }

    if (role === "STAFF") {
      if (
        keys.length !== 1 ||
        keys[0] !== "isActive" ||
        typeof body.isActive !== "boolean"
      ) {
        return NextResponse.json(
          { error: "کارمندان فقط مجاز به تغییر وضعیت محصول هستند" },
          { status: 403 }
        );
      }
    }

    const data: {
      name?: string;
      description?: string | null;
      price?: number;
      category?: string;
      image?: string | null;
      stock?: number;
      isActive?: boolean;
    } = {};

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
      if (
        typeof body.name !== "string" ||
        !body.name.trim() ||
        body.name.trim().length > 150
      ) {
        return NextResponse.json(
          { error: "نام محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.name = body.name.trim();
    }

    if ("category" in body) {
      if (
        typeof body.category !== "string" ||
        !body.category.trim() ||
        body.category.trim().length > 100
      ) {
        return NextResponse.json(
          { error: "دسته‌بندی محصول نامعتبر است" },
          { status: 400 }
        );
      }
      data.category = body.category.trim();
    }

    if ("price" in body) {
      const price = parseInteger(body.price);
      if (price === null) {
        return NextResponse.json(
          { error: "قیمت باید عدد صحیح و غیرمنفی باشد" },
          { status: 400 }
        );
      }
      data.price = price;
    }

    if ("stock" in body) {
      const stock = parseInteger(body.stock);
      if (stock === null) {
        return NextResponse.json(
          { error: "موجودی باید عدد صحیح و غیرمنفی باشد" },
          { status: 400 }
        );
      }
      data.stock = stock;
    }

    if ("description" in body) {
      if (
        body.description !== null &&
        typeof body.description !== "string"
      ) {
        return NextResponse.json(
          { error: "توضیحات محصول نامعتبر است" },
          { status: 400 }
        );
      }

      if (
        typeof body.description === "string" &&
        body.description.length > 5000
      ) {
        return NextResponse.json(
          { error: "توضیحات بیش از حد طولانی است" },
          { status: 400 }
        );
      }

      data.description = body.description as string | null;
    }

    if ("image" in body) {
      if (
        body.image !== null &&
        typeof body.image !== "string"
      ) {
        return NextResponse.json(
          { error: "آدرس تصویر نامعتبر است" },
          { status: 400 }
        );
      }

      if (
        typeof body.image === "string" &&
        body.image.length > 2048
      ) {
        return NextResponse.json(
          { error: "آدرس تصویر بیش از حد طولانی است" },
          { status: 400 }
        );
      }

      data.image = body.image as string | null;
    }

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data,
    });

    return NextResponse.json(updatedProduct);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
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

// حذف محصول؛ فقط مدیر ارشد
export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  try {
    const session = await auth();

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "فقط مدیر ارشد اجازه حذف محصول را دارد" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const productId = getProductId(id);

    if (!productId) {
      return NextResponse.json(
        { error: "شناسه محصول نامعتبر است" },
        { status: 400 }
      );
    }

    await prisma.product.delete({
      where: { id: productId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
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
