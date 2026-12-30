
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { auth } from "../../../../../auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "شناسه سفارش معتبر نیست." },
        { status: 400 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "ساختار درخواست معتبر نیست." },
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

    const data = body as Record<string, unknown>;
    const rating = data.rating;
    const comment = data.comment;

    if (
      !Number.isInteger(rating) ||
      (rating as number) < 1 ||
      (rating as number) > 5
    ) {
      return NextResponse.json(
        { error: "امتیاز باید بین ۱ تا ۵ باشد." },
        { status: 400 }
      );
    }

    if (
      comment !== undefined &&
      comment !== null &&
      typeof comment !== "string"
    ) {
      return NextResponse.json(
        { error: "متن بازخورد معتبر نیست." },
        { status: 400 }
      );
    }

    const cleanComment =
      typeof comment === "string" ? comment.trim() : "";

    if (cleanComment.length > 1000) {
      return NextResponse.json(
        { error: "توضیحات حداکثر ۱۰۰۰ کاراکتر باشد." },
        { status: 400 }
      );
    }

    const updated = await prisma.order.updateMany({
      where: {
        id: orderId,
        userId: session.user.id,
        status: "تحویل داده شده",
        feedbackRating: null,
      },
      data: {
        feedbackRating: rating as number,
        feedbackComment: cleanComment || null,
      },
    });

    if (updated.count !== 1) {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: {
          userId: true,
          status: true,
          feedbackRating: true,
        },
      });

      if (!order || order.userId !== session.user.id) {
        return NextResponse.json(
          { error: "سفارش یافت نشد." },
          { status: 404 }
        );
      }

      if (order.status !== "تحویل داده شده") {
        return NextResponse.json(
          { error: "فقط سفارش تحویل‌شده قابل ارزیابی است." },
          { status: 400 }
        );
      }

      if (order.feedbackRating !== null) {
        return NextResponse.json(
          { error: "برای این سفارش قبلاً بازخورد ثبت شده است." },
          { status: 409 }
        );
      }

      return NextResponse.json(
        { error: "ثبت بازخورد انجام نشد." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "بازخورد شما با موفقیت ثبت شد.",
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store, max-age=0",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "خطا در ثبت بازخورد. لطفاً دوباره تلاش کنید." },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}
