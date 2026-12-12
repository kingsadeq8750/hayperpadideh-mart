import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

export async function PATCH(request: Request) {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

    const { id, isActive } = await request.json(); // ID از داخل بادی خوانده می‌شود

    const updatedCoupon = await prisma.coupon.update({
      where: { id: Number(id) },
      data: { isActive },
    });

    return NextResponse.json(updatedCoupon, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در تغییر وضعیت" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

    const { id } = await request.json(); // ID از داخل بادی خوانده می‌شود

    await prisma.coupon.delete({ where: { id: Number(id) } });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در حذف کد" }, { status: 500 });
  }
}
