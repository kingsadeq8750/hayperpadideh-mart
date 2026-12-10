import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

    if (session.user.role === "ADMIN") {
      const tickets = await prisma.ticket.findMany({
        include: { user: true, replies: true },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(tickets);
    } else {
      const tickets = await prisma.ticket.findMany({
        where: { userId: session.user.id },
        include: { replies: true },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json(tickets);
    }
  } catch (error) {
    return NextResponse.json({ error: "خطا در دریافت تیکت‌ها" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

    const { subject, message } = await req.json();

    const newTicket = await prisma.ticket.create({
      data: {
        userId: session.user.id,
        subject,
        replies: {
          create: { senderId: session.user.id, message }
        }
      },
    });

    return NextResponse.json(newTicket, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در ثبت تیکت" }, { status: 500 });
  }
}