import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

export const runtime = "nodejs";

export async function GET() {
  try {
    // 1. بررسی نشست کاربر
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "لطفاً ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    // 2. بررسی مجدد نقش مدیر از دیتابیس
    const admin = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });

    if (admin?.role !== "ADMIN") {
      return NextResponse.json(
        { error: "دسترسی غیرمجاز" },
        { status: 403 }
      );
    }

    // 3. دریافت تمام اطلاعات در یک تراکنش
    const backupData = await prisma.$transaction(
      async (tx) => {
        const [
          users,
          products,
          orders,
          transactions,
          categories,
          reviews,
          wishlists,
          coupons,
          tickets,
          ticketReplies,
          notifications,
          inventoryLogs,
          adminLogs,
          productViews,
          globalDiscounts,
          accounts,
          sessions,
          verificationTokens,
        ] = await Promise.all([
          tx.user.findMany(),
          tx.product.findMany(),
          tx.order.findMany(),
          tx.transaction.findMany(),
          tx.category.findMany(),
          tx.review.findMany(),
          tx.wishlist.findMany(),
          tx.coupon.findMany(),
          tx.ticket.findMany(),
          tx.ticketReply.findMany(),
          tx.notification.findMany(),
          tx.inventoryLog.findMany(),
          tx.adminLog.findMany(),
          tx.productView.findMany(),
          tx.globalDiscount.findMany(),
          tx.account.findMany(),
          tx.session.findMany(),
          tx.verificationToken.findMany(),
        ]);

        return {
          users,
          products,
          orders,
          transactions,
          categories,
          reviews,
          wishlists,
          coupons,
          tickets,
          ticketReplies,
          notifications,
          inventoryLogs,
          adminLogs,
          productViews,
          globalDiscounts,
          accounts,
          sessions,
          verificationTokens,
        };
      },
      {
        isolationLevel: "RepeatableRead",
        maxWait: 10000,
        timeout: 120000,
      }
    );

    // 4. ساختار استاندارد فایل پشتیبان
    const backup = {
      application: "Hayper Padideh Mart",
      backupType: "FULL_DATABASE_BACKUP",
      formatVersion: "1.0",
      generatedAt: new Date().toISOString(),
      modelsCount: Object.keys(backupData).length,
      data: backupData,
    };

    // 5. تبدیل اطلاعات به JSON
    const jsonString = JSON.stringify(
      backup,
      (_key, value) =>
        typeof value === "bigint" ? value.toString() : value,
      2
    );

    // 6. نام‌گذاری فایل با تاریخ و ساعت
    const dateStr = new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

    const fileName = `hayper-padideh-backup-${dateStr}.json`;

    // 7. ارسال فایل برای دانلود
    return new NextResponse(jsonString, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "private, no-store, no-cache, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });

  } catch (error) {
    console.error("DATABASE BACKUP ERROR:", error);

    return NextResponse.json(
      { error: "خطا در تهیه نسخه پشتیبان دیتابیس" },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  }
}