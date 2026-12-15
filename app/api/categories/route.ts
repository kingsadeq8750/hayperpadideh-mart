
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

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

    return NextResponse.json(categories);
  } catch (error) {
    console.error("GET /api/categories failed:", error);

    return NextResponse.json(
      { error: "خطا در دریافت دسته‌بندی‌ها" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    // بررسی دسترسی مدیر یا کارمند
    const session = await auth();
    const role = (session?.user as any)?.role;

    if (!session?.user || !["ADMIN", "STAFF"].includes(role)) {
      return NextResponse.json(
        { error: "شما اجازه ثبت دسته‌بندی را ندارید" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { name, parentId } = body;

    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "نام دسته‌بندی الزامی است" },
        { status: 400 }
      );
    }

    // اعتبارسنجی شناسه دسته والد
    let validParentId: number | null = null;

    if (parentId !== undefined && parentId !== null && parentId !== "") {
      validParentId = Number(parentId);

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
        name: name.trim(),
        parentId: validParentId,
      },
      include: {
        parent: {
          select: { id: true, name: true },
        },
        children: true,
      },
    });

    return NextResponse.json(newCategory, { status: 201 });

  } catch (error: any) {
    console.error("POST /api/categories failed:", error);

    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "این دسته‌بندی قبلاً وجود دارد" },
        { status: 400 }
      );
    }

    if (error?.code === "P2003") {
      return NextResponse.json(
        { error: "دسته والد معتبر نیست" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "خطا در ثبت دسته‌بندی" },
      { status: 500 }
    );
  }
}
