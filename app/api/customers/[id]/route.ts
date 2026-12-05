import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { tags, adminNotes } = body;

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { tags, adminNotes },
    });

    return NextResponse.json(updatedUser, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در بروزرسانی اطلاعات" }, { status: 500 });
  }
}
