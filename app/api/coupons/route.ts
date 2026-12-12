import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function GET() {
  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(coupons, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در دریافت کدها" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
    }

    const { code, discountPercent } = await req.json();
    
    if (!code || !discountPercent) {
      return NextResponse.json({ error: "اطلاعات ناقص است" }, { status: 400 });
    }

    const newCoupon = await prisma.coupon.create({
      data: { 
        code: code.toUpperCase(), 
        discountPercent: Number(discountPercent) 
      },
    });

    return NextResponse.json(newCoupon, { status: 201 });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: "این کد تخفیف قبلا وجود دارد" }, { status: 400 });
    }
    return NextResponse.json({ error: "خطا در ثبت کد" }, { status: 500 });
  }
}
