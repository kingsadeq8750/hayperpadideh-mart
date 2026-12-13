
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { id: "asc" },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error("GET /api/categories failed:", error);

    return NextResponse.json(
      { error: "خطا در دریافت دسته‌ها" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { name } = await req.json();

    if (!name || typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "نام دسته الزامی است" },
        { status: 400 }
      );
    }

    const newCategory = await prisma.category.create({
      data: { name: name.trim() },
    });

    return NextResponse.json(newCategory, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/categories failed:", error);

    if (error?.code === "P2002") {
      return NextResponse.json(
        { error: "این دسته بندی قبلا وجود دارد" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "خطا در ثبت دسته" },
      { status: 500 }
    );
  }
}
