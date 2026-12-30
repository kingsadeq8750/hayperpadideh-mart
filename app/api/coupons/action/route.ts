
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

async function isAdmin() {
  const session = await auth();

  if (!session?.user?.id) return false;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  return user?.role === "ADMIN";
}

function validId(id: unknown): id is number {
  return (
    typeof id === "number" &&
    Number.isSafeInteger(id) &&
    id > 0
  );
}

function isNotFound(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2025"
  );
}

export async function PATCH(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست." },
        { status: 400 }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست." },
        { status: 400 }
      );
    }

    const { id, isActive } = body as {
      id?: unknown;
      isActive?: unknown;
    };

    if (!validId(id) || typeof isActive !== "boolean") {
      return NextResponse.json(
        { error: "شناسه یا وضعیت کد تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        code: true,
        discountPercent: true,
        isActive: true,
      },
    });

    return NextResponse.json(
      { success: true, coupon },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json(
        { error: "کد تخفیف پیدا نشد." },
        { status: 404 }
      );
    }

    console.error("COUPON UPDATE ERROR:", error);

    return NextResponse.json(
      { error: "خطا در تغییر وضعیت کد تخفیف." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز است." },
        { status: 403 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست." },
        { status: 400 }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست." },
        { status: 400 }
      );
    }

    const { id } = body as { id?: unknown };

    if (!validId(id)) {
      return NextResponse.json(
        { error: "شناسه کد تخفیف معتبر نیست." },
        { status: 400 }
      );
    }

    await prisma.coupon.delete({
      where: { id },
    });

    return NextResponse.json(
      { success: true },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    if (isNotFound(error)) {
      return NextResponse.json(
        { error: "کد تخفیف پیدا نشد." },
        { status: 404 }
      );
    }

    console.error("COUPON DELETE ERROR:", error);

    return NextResponse.json(
      { error: "خطا در حذف کد تخفیف." },
      { status: 500 }
    );
  }
}
