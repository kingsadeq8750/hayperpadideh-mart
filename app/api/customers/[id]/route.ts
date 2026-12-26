import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";
import { logAction } from "../../../../lib/logger";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. بررسی نشست
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "لطفاً ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    // 2. بررسی مجدد نقش از دیتابیس
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (currentUser?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "فقط مدیر کل اجازه ویرایش اطلاعات مشتریان را دارد." },
        { status: 403 }
      );
    }

    // 3. اعتبارسنجی شناسه
    const { id } = await params;

    if (!id || typeof id !== "string" || id.length > 128) {
      return NextResponse.json(
        { error: "شناسه مشتری نامعتبر است." },
        { status: 400 }
      );
    }

    // 4. اعتبارسنجی بدنه درخواست
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "ساختار اطلاعات ارسالی نامعتبر است." },
        { status: 400 }
      );
    }

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی نامعتبر است." },
        { status: 400 }
      );
    }

    const payload = body as Record<string, unknown>;

    const data: {
      tags?: string;
      adminNotes?: string;
    } = {};

    // 5. اعتبارسنجی برچسب‌ها
    if (payload.tags !== undefined) {
      if (
        typeof payload.tags !== "string" ||
        payload.tags.length > 500
      ) {
        return NextResponse.json(
          { error: "برچسب‌ها نامعتبر هستند یا بیش از حد طولانی‌اند." },
          { status: 400 }
        );
      }

      data.tags = payload.tags.trim();
    }

    // 6. اعتبارسنجی یادداشت مدیریتی
    if (payload.adminNotes !== undefined) {
      if (
        typeof payload.adminNotes !== "string" ||
        payload.adminNotes.length > 2000
      ) {
        return NextResponse.json(
          { error: "یادداشت مدیریتی نامعتبر است یا بیش از حد طولانی است." },
          { status: 400 }
        );
      }

      data.adminNotes = payload.adminNotes.trim();
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "هیچ اطلاعات معتبری برای ویرایش ارسال نشده است." },
        { status: 400 }
      );
    }

    // 7. بررسی وجود مشتری
    const customer = await prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!customer) {
      return NextResponse.json(
        { error: "مشتری موردنظر پیدا نشد." },
        { status: 404 }
      );
    }

    // 8. بروزرسانی با محدودیت خروجی
    const updatedUser = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        tags: true,
        adminNotes: true,
      },
    });

    // 9. ثبت گزارش مدیریتی بدون ذخیره متن خصوصی یادداشت
    await logAction(
      session.user.id,
      "ویرایش اطلاعات مشتری در CRM",
      `اطلاعات مشتری با شناسه ${id} ویرایش شد.`
    );

    return NextResponse.json(
      {
        message: "اطلاعات مشتری با موفقیت بروزرسانی شد.",
        customer: updatedUser,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("CUSTOMER UPDATE ERROR:", error);

    return NextResponse.json(
      { error: "خطا در بروزرسانی اطلاعات مشتری." },
      { status: 500 }
    );
  }
}