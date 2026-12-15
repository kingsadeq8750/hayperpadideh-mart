
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

// دریافت قوانین فعال تخفیف برای فروشگاه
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

    return NextResponse.json(discounts, { status: 200 });
  } catch (error) {
    console.error("Discount GET error:", error);
    return NextResponse.json(
      { error: "خطا در دریافت قوانین تخفیف" },
      { status: 500 }
    );
  }
}

// ثبت قانون جدید؛ فقط مدیر
export async function POST(req: Request) {
  try {
    const session = await auth();

    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const body = await req.json();

    const title =
      typeof body.title === "string" ? body.title.trim() : "";

    const minAmount = Number(body.minAmount);
    const discountPercent = Number(body.discountPercent);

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
        { status: 400 }
      );
    }

    const newDiscount = await prisma.globalDiscount.create({
      data: {
        title,
        minAmount,
        discountPercent,
        isActive: true,
      },
    });

    return NextResponse.json(newDiscount, { status: 201 });
  } catch (error) {
    console.error("Discount POST error:", error);
    return NextResponse.json(
      { error: "خطا در ثبت قانون تخفیف" },
      { status: 500 }
    );
  }
}
