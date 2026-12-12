import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { auth } from "../../../../auth";
import { sendSms } from "../../../../lib/sms";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (session?.user?.role !== "ADMIN") {
      return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
    }

    const { segment, message } = await req.json();

    if (!message) {
      return NextResponse.json({ error: "متن پیامک الزامی است" }, { status: 400 });
    }

    const users = await prisma.user.findMany({
      where: { role: "USER" },
      include: {
        orders: {
          where: { status: { notIn: ["جدید", "لغو شده"] } },
          orderBy: { createdAt: "desc" }
        }
      }
    });

    const targetUsers = users.filter(user => {
      const paidOrders = user.orders;
      const orderCount = paidOrders.length;
      const totalSpent = paidOrders.reduce((sum, o) => sum + o.total, 0);
      
      const lastOrderDate = paidOrders[0]?.createdAt;
      const daysSinceLastOrder = lastOrderDate 
        ? Math.floor((new Date().getTime() - new Date(lastOrderDate).getTime()) / (1000 * 3600 * 24)) 
        : 9999;

      if (segment === "all") return true;
      if (segment === "vip") return orderCount >= 3 || totalSpent > 500000;
      if (segment === "at-risk") return daysSinceLastOrder > 30 && daysSinceLastOrder !== 9999;
      if (segment === "new") return orderCount === 1 && daysSinceLastOrder <= 7;
      
      return false;
    });

    if (targetUsers.length === 0) {
      return NextResponse.json({ error: "هیچ کاربری در این دسته‌بندی یافت نشد" }, { status: 400 });
    }

    for (const user of targetUsers) {
      const lastOrder = user.orders[0];
      if (lastOrder && lastOrder.phone) {
        await sendSms(lastOrder.phone, message);
      }
    }

    return NextResponse.json({ success: true, count: targetUsers.length });

  } catch (error: any) {
    console.error("CAMPAIGN ERROR:", error);
    return NextResponse.json({ error: "خطا در ارسال کمپین" }, { status: 500 });
  }
}
