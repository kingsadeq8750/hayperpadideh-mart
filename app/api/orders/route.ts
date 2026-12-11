import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { customerName, phone, address, total, items, userId, lat, lng, discountAmount, couponCode, customerNotes, pointsUsed } = body;

    const newOrder = await prisma.$transaction(async (tx) => {
      
      // ۱. مدیریت امتیازها (اگر کاربر لاگین بود)
      let earnedPoints = 0;
      if (userId) {
        const user = await tx.user.findUnique({ where: { id: userId } });
        
        if (pointsUsed && pointsUsed > 0) {
          if (!user || user.points < pointsUsed) {
            throw new Error("امتیاز کافی برای استفاده ندارید.");
          }
          // کسر امتیاز مصرفی
          await tx.user.update({
            where: { id: userId },
            data: { points: { decrement: Number(pointsUsed) } }
          });
        }

        // محاسبه امتیاز جدید (به ازای هر ۱۰,۰۰۰ تومان، ۱ امتیاز)
        earnedPoints = Math.floor(Number(total) / 10000);
        if (earnedPoints > 0) {
          await tx.user.update({
            where: { id: userId },
            data: { points: { increment: earnedPoints } }
          });
        }
      }

      // ۲. چک کردن و کم کردن موجودی محصولات
      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.id } });
        if (!product) throw new Error(`محصول ${item.name} یافت نشد.`);
        if (product.stock < item.quantity) throw new Error(`موجودی ${item.name} کافی نیست.`);

        const updatedProduct = await tx.product.update({
          where: { id: item.id },
          data: { stock: { decrement: item.quantity } }
        });

        if (updatedProduct.stock === 0) {
          await tx.product.update({ where: { id: item.id }, data: { isActive: false } });
        }
      }

      // ۳. ثبت سفارش
      return await tx.order.create({
        data: { 
          customerName, phone, address, total: Number(total), items, 
          userId: userId || null,
          lat: lat ? Number(lat) : null,
          lng: lng ? Number(lng) : null,
          discountAmount: discountAmount ? Number(discountAmount) : 0,
          couponCode: couponCode || null,
          customerNotes: customerNotes || null,
          status: "جدید",
        },
      });
    });

    return NextResponse.json(newOrder, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "خطا در ثبت سفارش" }, { status: 400 });
  }
}
// (تابع GET بدون تغییر باقی می‌ماند)
export async function GET() {
  try {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(orders, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: "خطا در دریافت سفارشات" }, { status: 500 });
  }
}
