import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

const headers = {
  "Cache-Control": "private, no-store",
};

export async function GET() {
  try {
    const discounts = await prisma.globalDiscount.findMany({
      where: { isActive: true },
      orderBy: { minAmount: "asc" },
      select: {
        id: true,
        title: true,
        minAmount: true,
        discountPercent: true,
      },
    });

    return NextResponse.json(discounts, {
      status: 200,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در دریافت قوانین تخفیف" },
      { status: 500, headers }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید" },
        { status: 401, headers }
      );
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (currentUser?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403, headers }
      );
    }

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "ساختار درخواست نامعتبر است" },
        { status: 400, headers }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی نامعتبر است" },
        { status: 400, headers }
      );
    }

    const data = body as {
      title?: unknown;
      minAmount?: unknown;
      discountPercent?: unknown;
    };

    const title =
      typeof data.title === "string" ? data.title.trim() : "";

    const minAmount = Number(data.minAmount);
    const discountPercent = Number(data.discountPercent);

    if (
      !title ||
      title.length > 100 ||
      !Number.isSafeInteger(minAmount) ||
      minAmount <= 0 ||
      !Number.isInteger(discountPercent) ||
      discountPercent < 1 ||
      discountPercent > 100
    ) {
      return NextResponse.json(
        { error: "اطلاعات تخفیف معتبر نیست" },
        { status: 400, headers }
      );
    }

    const newDiscount = await prisma.globalDiscount.create({
      data: {
        title,
        minAmount,
        discountPercent,
        isActive: true,
      },
      select: {
        id: true,
        title: true,
        minAmount: true,
        discountPercent: true,
        isActive: true,
      },
    });

    return NextResponse.json(newDiscount, {
      status: 201,
      headers,
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در ثبت قانون تخفیف" },
      { status: 500, headers }
    );
  }
}