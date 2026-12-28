import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";

export async function GET() {
  try {
    // 1. احراز هویت
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "لطفاً ابتدا وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    // 2. بررسی نقش مدیر از دیتابیس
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

    // 3. تهیه اطلاعات بدون داده‌های امنیتی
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
        ] = await Promise.all([
          tx.user.findMany({
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              tags: true,
              adminNotes: true,
              points: true,
              emailVerified: true,
              image: true,
            },
          }),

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
        };
      },
      {
        isolationLevel: "RepeatableRead",
        maxWait: 10000,
        timeout: 120000,
      }
    );

    // 4. ساختار فایل پشتیبان
    const backup = {
      application: "Hayper Padideh Mart",
      backupType: "SAFE_APPLICATION_BACKUP",
      formatVersion: "2.0",
      generatedAt: new Date().toISOString(),
      security: {
        passwordsExcluded: true,
        oauthTokensExcluded: true,
        sessionsExcluded: true,
        verificationTokensExcluded: true,
      },
      modelsCount: Object.keys(backupData).length,
      data: backupData,
    };

    // 5. تبدیل به JSON
    const jsonString = JSON.stringify(
      backup,
      (_key, value) =>
        typeof value === "bigint" ? value.toString() : value,
      2
    );

    // 6. نام فایل
    const dateStr = new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

    const fileName = `hayper-padideh-backup-${dateStr}.json`;

    // 7. ارسال فایل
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