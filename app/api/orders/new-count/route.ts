
import { NextResponse } from "next/server";
import { auth } from "../../../../auth";
import { prisma } from "../../../../lib/prisma";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (!user || !["ADMIN", "STAFF"].includes(user.role)) {
      return NextResponse.json(
        { error: "شما اجازه دسترسی ندارید." },
        { status: 403 }
      );
    }

    const count = await prisma.order.count({
      where: { status: "جدید" },
    });

    return NextResponse.json(
      { count },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "خطا در دریافت تعداد سفارش‌ها." },
      { status: 500 }
    );
  }
}
