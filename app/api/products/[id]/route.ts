import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role)) {
      return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    // اگر کاربر کارمند باشد، فقط اجازه تغییر وضعیت (isActive) را دارد
    if (session.user.role === "STAFF") {
      if (Object.keys(body).length > 1 || !('isActive' in body)) {
        return NextResponse.json({ error: "کارمندان فقط مجاز به تغییر وضعیت موجودی هستند" }, { status: 403 });
      }
    }

    // اگر ادمین باشد، دسترسی کامل دارد
    const updatedProduct = await prisma.product.update({
      where: { id: Number(id) },
      data: {
        isActive: body.isActive !== undefined ? body.isActive : undefined,
        name: body.name !== undefined ? body.name : undefined,
        price: body.price !== undefined ? Number(body.price) : undefined,
        stock: body.stock !== undefined ? Number(body.stock) : undefined,
        description: body.description !== undefined ? body.description : undefined,
        category: body.category !== undefined ? body.category : undefined,
        image: body.image !== undefined ? body.image : undefined,
      },
    });

    return NextResponse.json(updatedProduct, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در ویرایش" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "فقط مدیر ارشد می‌تواند محصول را حذف کند" }, { status: 403 });
    }

    const { id } = await params;
    await prisma.product.delete({ where: { id: Number(id) } });
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در حذف محصول" }, { status: 500 });
  }
}
