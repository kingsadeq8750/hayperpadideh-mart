
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.code !== "string"
    ) {
      return NextResponse.json(
        { error: "کد تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    const code = body.code.trim().toUpperCase();

    if (!code || code.length > 50) {
      return NextResponse.json(
        { error: "کد تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code },
      select: {
        code: true,
        discountPercent: true,
        isActive: true,
      },
    });

    if (
      !coupon ||
      !coupon.isActive ||
      !Number.isInteger(coupon.discountPercent) ||
      coupon.discountPercent < 1 ||
      coupon.discountPercent > 100
    ) {
      return NextResponse.json(
        { error: "کد تخفیف نامعتبر یا غیرفعال است." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        valid: true,
        code: coupon.code,
        discountPercent: coupon.discountPercent,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("COUPON VALIDATION ERROR:", error);

    return NextResponse.json(
      { error: "خطا در بررسی کد تخفیف." },
      { status: 500 }
    );
  }
}
