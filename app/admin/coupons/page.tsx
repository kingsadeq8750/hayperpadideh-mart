import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AdminCouponManager from "../../components/AdminCouponManager";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function AdminCouponsPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/admin/orders");

  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800">مدیریت کدهای تخفیف</h1>
          <p className="text-sm text-slate-500">ساخت و مدیریت کدهای بازاریابی</p>
        </div>
      </div>
      <AdminCouponManager coupons={coupons} />
    </div>
  );
}