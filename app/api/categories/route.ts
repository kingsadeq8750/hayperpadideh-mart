
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        parent: {
          select: { id: true, name: true },
        },
        children: {
          select: { id: true, name: true, parentId: true },
        },
      },
      orderBy: { id: "asc" },
    });

    return NextResponse.json(categories, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در دریافت دسته‌بندی‌ها" },
      { status: 500 }
    );
  }
}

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

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!user || !["ADMIN", "STAFF"].includes(user.role)) {
      return NextResponse.json(
        { error: "اجازه ثبت دسته‌بندی را ندارید" },
        { status: 403 }
      );
    }

    let body: unknown;

    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات ارسالی نامعتبر است" },
        { status: 400 }
      );
    }

    if (!isRecord(body)) {
      return NextResponse.json(
        { error: "ساختار اطلاعات نامعتبر است" },
        { status: 400 }
      );
    }

    if (
      Object.keys(body).some(
        (key) => !["name", "parentId"].includes(key)
      )
    ) {
      return NextResponse.json(
        { error: "فیلد غیرمجاز ارسال شده است" },
        { status: 400 }
      );
    }

    if (
      typeof body.name !== "string" ||
      !body.name.trim() ||
      body.name.trim().length > 100
    ) {
      return NextResponse.json(
        { error: "نام دسته‌بندی باید بین ۱ تا ۱۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    let validParentId: number | null = null;

    if (
      body.parentId !== undefined &&
      body.parentId !== null &&
      body.parentId !== ""
    ) {
      const rawParentId = body.parentId;

      if (
        typeof rawParentId !== "number" &&
        typeof rawParentId !== "string"
      ) {
        return NextResponse.json(
          { error: "شناسه دسته والد نامعتبر است" },
          { status: 400 }
        );
      }

      if (
        typeof rawParentId === "string" &&
        !/^[1-9]\d*$/.test(rawParentId)
      ) {
        return NextResponse.json(
          { error: "شناسه دسته والد نامعتبر است" },
          { status: 400 }
        );
      }

      validParentId = Number(rawParentId);

      if (
        !Number.isSafeInteger(validParentId) ||
        validParentId <= 0
      ) {
        return NextResponse.json(
          { error: "شناسه دسته والد نامعتبر است" },
          { status: 400 }
        );
      }

      const parent = await prisma.category.findUnique({
        where: { id: validParentId },
        select: { id: true },
      });

      if (!parent) {
        return NextResponse.json(
          { error: "دسته والد موردنظر وجود ندارد" },
          { status: 404 }
        );
      }
    }

    const newCategory = await prisma.category.create({
      data: {
        name: body.name.trim(),
        parentId: validParentId,
      },
      include: {
        parent: {
          select: { id: true, name: true },
        },
        children: {
          select: { id: true, name: true, parentId: true },
        },
      },
    });

    return NextResponse.json(newCategory, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "این دسته‌بندی قبلاً وجود دارد" },
        { status: 409 }
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      return NextResponse.json(
        { error: "دسته والد معتبر نیست" },
        { status: 400 }
      );
    }

    console.error("CATEGORY API ERROR");

    return NextResponse.json(
      { error: "خطا در ثبت دسته‌بندی" },
      { status: 500 }
    );
  }
}
