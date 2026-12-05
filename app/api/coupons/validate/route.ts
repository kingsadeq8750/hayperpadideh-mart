import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function POST(req: Request) {
  const { code } = await req.json();
  const coupon = await prisma.coupon.findUnique({ where: { code } });
  
  if (!coupon || !coupon.isActive) {
    return NextResponse.json({ error: "کد تخفیف نامعتبر است" }, { status: 400 });
  }
  return NextResponse.json({ discountPercent: coupon.discountPercent, code: coupon.code });
}
