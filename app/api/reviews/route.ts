
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "لطفاً وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست" },
        { status: 400 }
      );
    }

    const { productId, rating, comment } = body as {
      productId?: unknown;
      rating?: unknown;
      comment?: unknown;
    };

    if (
      typeof productId !== "number" ||
      !Number.isSafeInteger(productId) ||
      productId <= 0
    ) {
      return NextResponse.json(
        { error: "شناسه محصول معتبر نیست" },
        { status: 400 }
      );
    }

    if (
      typeof rating !== "number" ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return NextResponse.json(
        { error: "امتیاز باید عددی بین ۱ تا ۵ باشد" },
        { status: 400 }
      );
    }

    if (
      comment !== undefined &&
      comment !== null &&
      typeof comment !== "string"
    ) {
      return NextResponse.json(
        { error: "متن دیدگاه معتبر نیست" },
        { status: 400 }
      );
    }

    const cleanComment =
      typeof comment === "string" ? comment.trim() : "";

    if (cleanComment.length > 1000) {
      return NextResponse.json(
        { error: "متن دیدگاه نباید بیشتر از ۱۰۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        isActive: true,
      },
      select: { id: true },
    });

    if (!product) {
      return NextResponse.json(
        { error: "محصول پیدا نشد یا فعال نیست" },
        { status: 404 }
      );
    }

    const review = await prisma.review.create({
      data: {
        userId,
        productId,
        rating,
        comment: cleanComment || null,
      },
      select: {
        id: true,
        productId: true,
        rating: true,
        comment: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      { success: true, review },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "شما قبلاً برای این محصول دیدگاه ثبت کرده‌اید" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "ثبت دیدگاه با خطا مواجه شد" },
      { status: 500 }
    );
  }
}
