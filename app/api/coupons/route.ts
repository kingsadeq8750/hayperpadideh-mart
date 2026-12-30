
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function GET() {
  try {
    // فقط کدهای فعال و اطلاعات لازم برای مشتری
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        discountPercent: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(coupons, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در دریافت کدهای تخفیف." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    // احراز هویت
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    // بررسی نقش فعلی از دیتابیس
    const currentUser = await prisma.user.findUnique({
      where: {
        id: session.user.id,
      },
      select: {
        role: true,
      },
    });

    if (currentUser?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    // اعتبارسنجی بدنه درخواست
    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست." },
        { status: 400 }
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "ساختار اطلاعات نامعتبر است." },
        { status: 400 }
      );
    }

    const data = body as {
      code?: unknown;
      discountPercent?: unknown;
    };

    // اعتبارسنجی کد
    if (typeof data.code !== "string") {
      return NextResponse.json(
        { error: "کد تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    const code = data.code.trim().toUpperCase();

    if (
      code.length < 3 ||
      code.length > 40 ||
      !/^[A-Z0-9_-]+$/.test(code)
    ) {
      return NextResponse.json(
        {
          error:
            "کد تخفیف باید بین ۳ تا ۴۰ کاراکتر و شامل حروف انگلیسی، عدد، خط تیره یا زیرخط باشد.",
        },
        { status: 400 }
      );
    }

    // اعتبارسنجی درصد تخفیف
    const discountPercent = data.discountPercent;

    if (
      typeof discountPercent !== "number" ||
      !Number.isInteger(discountPercent) ||
      discountPercent < 1 ||
      discountPercent > 100
    ) {
      return NextResponse.json(
        { error: "درصد تخفیف باید عدد صحیح بین ۱ تا ۱۰۰ باشد." },
        { status: 400 }
      );
    }

    const newCoupon = await prisma.coupon.create({
      data: {
        code,
        discountPercent,
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        discountPercent: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(newCoupon, {
      status: 201,
      headers: {
        "Cache-Control": "no-store",
      },
    });

  } catch (error: unknown) {
    const prismaError = error as { code?: string };

    if (prismaError?.code === "P2002") {
      return NextResponse.json(
        { error: "این کد تخفیف قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    console.error("COUPON CREATE ERROR:", error);

    return NextResponse.json(
      { error: "ثبت کد تخفیف با خطا مواجه شد." },
      { status: 500 }
    );
  }
}
