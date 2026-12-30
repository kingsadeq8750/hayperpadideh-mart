
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "لطفاً وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const ticketId = Number(id);

    if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(ticketId)) {
      return NextResponse.json(
        { error: "شناسه تیکت معتبر نیست" },
        { status: 400 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست" },
        { status: 400 }
      );
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست" },
        { status: 400 }
      );
    }

    const { message } = body as { message?: unknown };

    if (typeof message !== "string") {
      return NextResponse.json(
        { error: "متن پاسخ الزامی است" },
        { status: 400 }
      );
    }

    const cleanMessage = message.trim();

    if (cleanMessage.length < 1 || cleanMessage.length > 5000) {
      return NextResponse.json(
        { error: "متن پاسخ باید حداکثر ۵۰۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });

    if (!currentUser) {
      return NextResponse.json(
        { error: "حساب کاربری پیدا نشد" },
        { status: 401 }
      );
    }

    const isAdmin = currentUser.role === "ADMIN";

    const ticket = await prisma.ticket.findFirst({
      where: {
        id: ticketId,
        ...(isAdmin ? {} : { userId }),
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { error: "تیکت پیدا نشد یا اجازه دسترسی ندارید" },
        { status: 404 }
      );
    }

    if (ticket.status === "بسته شده") {
      return NextResponse.json(
        { error: "امکان پاسخ به تیکت بسته‌شده وجود ندارد" },
        { status: 409 }
      );
    }

    const reply = await prisma.$transaction(async (tx) => {
      const updated = await tx.ticket.updateMany({
        where: {
          id: ticketId,
          ...(isAdmin ? {} : { userId }),
          status: { not: "بسته شده" },
        },
        data: {
          status: isAdmin ? "پاسخ داده شده" : "باز",
        },
      });

      if (updated.count !== 1) {
        throw new Error("TICKET_UPDATE_CONFLICT");
      }

      return tx.ticketReply.create({
        data: {
          ticketId,
          senderId: userId,
          message: cleanMessage,
        },
        select: {
          id: true,
          ticketId: true,
          senderId: true,
          message: true,
          createdAt: true,
        },
      });
    });

    return NextResponse.json(reply, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "TICKET_UPDATE_CONFLICT"
    ) {
      return NextResponse.json(
        { error: "وضعیت تیکت تغییر کرده است؛ صفحه را تازه‌سازی کنید" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "خطا در ثبت پاسخ" },
      { status: 500 }
    );
  }
}
