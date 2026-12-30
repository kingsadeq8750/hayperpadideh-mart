
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validText(value: unknown, min: number, max: number): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= min &&
    value.trim().length <= max
  );
}

export async function GET() {
  try {
    const session = await auth();
    let isAdmin = false;

    if (session?.user?.id) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true },
      });

      isAdmin = user?.role === "ADMIN";
    }

    const products = await prisma.product.findMany({
      where: isAdmin ? {} : { isActive: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(products, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در دریافت محصولات" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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
        { error: "فقط مدیر مجاز به ثبت محصول است" },
        { status: 403 }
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
      "name",
      "description",
      "price",
      "category",
      "image",
      "stock",
    ];

    if (Object.keys(body).some((key) => !allowedFields.includes(key))) {
      return NextResponse.json(
        { error: "فیلد غیرمجاز ارسال شده است" },
        { status: 400 }
      );
    }

    if (!validText(body.name, 1, 200)) {
      return NextResponse.json(
        { error: "نام محصول باید بین ۱ تا ۲۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    if (!validText(body.category, 1, 100)) {
      return NextResponse.json(
        { error: "دسته‌بندی محصول نامعتبر است" },
        { status: 400 }
      );
    }

    if (
      typeof body.price !== "number" ||
      !Number.isSafeInteger(body.price) ||
      body.price <= 0
    ) {
      return NextResponse.json(
        { error: "قیمت محصول باید عدد صحیح و بیشتر از صفر باشد" },
        { status: 400 }
      );
    }

    const stock = body.stock === undefined ? 0 : body.stock;

    if (
      typeof stock !== "number" ||
      !Number.isSafeInteger(stock) ||
      stock < 0 ||
      stock > 1000000000
    ) {
      return NextResponse.json(
        { error: "موجودی محصول نامعتبر است" },
        { status: 400 }
      );
    }

    const description = body.description === undefined
      ? null
      : body.description;

    if (
      description !== null &&
      (typeof description !== "string" || description.length > 5000)
    ) {
      return NextResponse.json(
        { error: "توضیحات محصول نباید بیشتر از ۵۰۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    const image = body.image === undefined ? null : body.image;

    if (
      image !== null &&
      (typeof image !== "string" || image.length > 2048)
    ) {
      return NextResponse.json(
        { error: "آدرس تصویر محصول نامعتبر است" },
        { status: 400 }
      );
    }

    const product = await prisma.product.create({
      data: {
        name: body.name.trim(),
        description,
        price: body.price,
        category: body.category.trim(),
        image,
        stock,
        isActive: true,
      },
    });

    return NextResponse.json(product, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در ثبت محصول" },
      { status: 500 }
    );
  }
}
