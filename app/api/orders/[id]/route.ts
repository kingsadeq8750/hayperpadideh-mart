
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";
import { logAction } from "../../../../lib/logger";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (
      !session?.user?.id ||
      !["ADMIN", "STAFF"].includes(session.user.role)
    ) {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const orderId = Number(id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return NextResponse.json(
        { error: "شناسه سفارش نامعتبر است" },
        { status: 400 }
      );
    }

    const body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی نامعتبر است" },
        { status: 400 }
      );
    }

    const data: {
      status?: string;
      preparationTime?: string | null;
      trackingCode?: string | null;
    } = {};

    if (body.status !== undefined) {
      if (
        typeof body.status !== "string" ||
        !body.status.trim()
      ) {
        return NextResponse.json(
          { error: "وضعیت سفارش نامعتبر است" },
          { status: 400 }
        );
      }

      data.status = body.status.trim();
    }

    if (body.preparationTime !== undefined) {
      if (
        body.preparationTime !== null &&
        typeof body.preparationTime !== "string"
      ) {
        return NextResponse.json(
          { error: "زمان آماده‌سازی نامعتبر است" },
          { status: 400 }
        );
      }

      data.preparationTime = body.preparationTime;
    }

    if (body.trackingCode !== undefined) {
      if (
        body.trackingCode !== null &&
        typeof body.trackingCode !== "string"
      ) {
        return NextResponse.json(
          { error: "کد رهگیری نامعتبر است" },
          { status: 400 }
        );
      }

      data.trackingCode = body.trackingCode;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "هیچ تغییری ارسال نشده است" },
        { status: 400 }
      );
    }

    const oldOrder = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!oldOrder) {
      return NextResponse.json(
        { error: "سفارش پیدا نشد" },
        { status: 404 }
      );
    }

    // فقط مدیر کل می‌تواند وضعیت سفارش تحویل‌شده را اصلاح کند.
    if (
      oldOrder.status === "تحویل داده شده" &&
      data.status !== undefined &&
      data.status !== oldOrder.status &&
      session.user.role !== "ADMIN"
    ) {
      return NextResponse.json(
        {
          error:
            "فقط مدیر کل اجازه اصلاح وضعیت سفارش تحویل‌شده را دارد.",
        },
        { status: 403 }
      );
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data,
    });

    if (
      data.status !== undefined &&
      data.status !== oldOrder.status
    ) {
      const isAdminCorrection =
        oldOrder.status === "تحویل داده شده" &&
        session.user.role === "ADMIN";

      await logAction(
        session.user.id,
        isAdminCorrection
          ? "اصلاح وضعیت سفارش تحویل‌شده توسط مدیر"
          : "تغییر وضعیت سفارش",
        `سفارش #${orderId} از وضعیت "${oldOrder.status}" به "${data.status}" تغییر یافت.`
      );

      if (oldOrder.userId) {
        await prisma.notification.create({
          data: {
            userId: oldOrder.userId,
            title: "تغییر وضعیت سفارش",
            message: `وضعیت سفارش #${orderId} به "${data.status}" تغییر یافت.`,
            link: "/profile",
          },
        });
      }
    }

    return NextResponse.json(updatedOrder, { status: 200 });

  } catch (error) {
    console.error("UPDATE ORDER ERROR:", error);

    return NextResponse.json(
      { error: "خطا در بروزرسانی سفارش" },
      { status: 500 }
    );
  }
}
