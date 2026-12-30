
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) {
      return NextResponse.json(
        { error: "لطفاً وارد حساب کاربری شوید" },
        { status: 401 }
      );
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!currentUser) {
      return NextResponse.json(
        { error: "حساب کاربری پیدا نشد" },
        { status: 401 }
      );
    }

    const isAdmin = currentUser.role === "ADMIN";

    const tickets = await prisma.ticket.findMany({
      where: isAdmin ? undefined : { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        subject: true,
        status: true,
        createdAt: true,
        user: isAdmin
          ? {
              select: {
                id: true,
                name: true,
              },
            }
          : false,
        replies: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            senderId: true,
            message: true,
            createdAt: true,
          },
        },
      },
    });

    return NextResponse.json(tickets, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در دریافت تیکت‌ها" },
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

    let body: unknown;

    try {
      body = await req.json();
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

    const { subject, message } = body as {
      subject?: unknown;
      message?: unknown;
    };

    if (typeof subject !== "string" || typeof message !== "string") {
      return NextResponse.json(
        { error: "عنوان و متن تیکت الزامی است" },
        { status: 400 }
      );
    }

    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanSubject.length < 3 || cleanSubject.length > 120) {
      return NextResponse.json(
        { error: "عنوان تیکت باید بین ۳ تا ۱۲۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    if (cleanMessage.length < 1 || cleanMessage.length > 5000) {
      return NextResponse.json(
        { error: "متن پیام باید حداکثر ۵۰۰۰ کاراکتر باشد" },
        { status: 400 }
      );
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!currentUser) {
      return NextResponse.json(
        { error: "حساب کاربری پیدا نشد" },
        { status: 401 }
      );
    }

    const newTicket = await prisma.ticket.create({
      data: {
        userId,
        subject: cleanSubject,
        replies: {
          create: {
            senderId: userId,
            message: cleanMessage,
          },
        },
      },
      select: {
        id: true,
        subject: true,
        status: true,
        createdAt: true,
        replies: {
          select: {
            id: true,
            senderId: true,
            message: true,
            createdAt: true,
          },
        },
      },
    });

    return NextResponse.json(newTicket, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "خطا در ثبت تیکت" },
      { status: 500 }
    );
  }
}
