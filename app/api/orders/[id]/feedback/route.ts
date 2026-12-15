
import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { auth } from "../../../../../auth";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. بررسی ورود کاربر
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    // 2. بررسی شناسه سفارش
    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "شناسه سفارش معتبر نیست." },
        { status: 400 }
      );
    }

    // 3. دریافت اطلاعات ارسالی
    const body = await request.json();
    const { rating, comment } = body;

    // 4. اعتبارسنجی امتیاز
    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      return NextResponse.json(
        { error: "امتیاز باید بین ۱ تا ۵ باشد." },
        { status: 400 }
      );
    }

    // 5. اعتبارسنجی توضیحات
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

    // 6. ثبت فقط برای سفارش متعلق به کاربر
    // و فقط سفارش تحویل‌شده و بدون بازخورد
    const updated = await prisma.order.updateMany({
      where: {
        id: orderId,
        userId: session.user.id,
        status: "تحویل داده شده",
        feedbackRating: null,
      },
      data: {
        feedbackRating: rating,
        feedbackComment: cleanComment || null,
      },
    });

    // 7. بررسی نتیجه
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
      { status: 200 }
    );

  } catch (error) {
    console.error("FEEDBACK API ERROR:", error);

    return NextResponse.json(
      { error: "خطا در ثبت بازخورد. لطفاً دوباره تلاش کنید." },
      { status: 500 }
    );
  }
}
