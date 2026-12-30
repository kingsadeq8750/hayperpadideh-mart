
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

    const { productId } = body as { productId?: unknown };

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

    const existing = await prisma.wishlist.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      await prisma.wishlist.deleteMany({
        where: {
          id: existing.id,
          userId,
        },
      });

      return NextResponse.json(
        { added: false },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    try {
      await prisma.wishlist.create({
        data: {
          userId,
          productId,
        },
      });
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        return NextResponse.json(
          { added: true },
          { headers: { "Cache-Control": "no-store" } }
        );
      }

      throw error;
    }

    return NextResponse.json(
      { added: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "به‌روزرسانی علاقه‌مندی با خطا مواجه شد" },
      { status: 500 }
    );
  }
}
