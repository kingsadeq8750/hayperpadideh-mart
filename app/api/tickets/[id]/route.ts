import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

    const { id } = await params;
    const { message } = await request.json();

    const reply = await prisma.ticketReply.create({
      data: {
        ticketId: Number(id),
        senderId: session.user.id,
        message,
      }
    });

    // اگر ادمین پاسخ داد، وضعیت تیکت را تغییر بده
    if (session.user.role === "ADMIN") {
      await prisma.ticket.update({
        where: { id: Number(id) },
        data: { status: "پاسخ داده شده" }
      });
    } else {
      await prisma.ticket.update({
        where: { id: Number(id) },
        data: { status: "باز" }
      });
    }

    return NextResponse.json(reply, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در ثبت پاسخ" }, { status: 500 });
  }
}