import AdminInstallButton from "../components/AdminInstallButton";
import { prisma } from "../../lib/prisma";
import Link from "next/link";
import AdminSalesChart from "../components/AdminSalesChart";
import { Package, ShoppingCart, Users, DollarSign, Shield } from "lucide-react";
import { auth } from "../../auth";
import { redirect } from "next/navigation";

export default async function AdminDashboard() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  
  if (session.user.role === "STAFF") redirect("/admin/orders");

  const totalProducts = await prisma.product.count();
  const totalOrders = await prisma.order.count();
  const totalUsers = await prisma.user.count();
  
  const salesAggregate = await prisma.order.aggregate({
    _sum: { total: true },
    where: { status: { contains: "پرداخت شده" } }
  });
  const totalSales = salesAggregate._sum.total ?? 0;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentOrders = await prisma.order.findMany({
    where: { createdAt: { gte: sevenDaysAgo }, status: { contains: "پرداخت شده" } },
    select: { createdAt: true, total: true }
  });

  const chartData = [];
  const daysMap = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dayTotal = recentOrders.filter(order => order.createdAt.toDateString() === d.toDateString()).reduce((sum, order) => sum + order.total, 0);
    chartData.push({ name: daysMap[d.getDay()], total: dayTotal });
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      <div className="flex justify-between items-center mb-8">
  <h1 className="text-2xl font-black text-slate-800">داشبورد مدیریت</h1>
  <AdminInstallButton />
</div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        <Link href="/admin/products" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:border-blue-300 transition-colors">
          <span className="text-slate-500 text-sm font-medium block mb-2">کل محصولات</span>
          <span className="text-2xl font-black text-slate-800">{totalProducts}</span>
        </Link>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <span className="text-slate-500 text-sm font-medium block mb-2">کل سفارشات</span>
          <span className="text-2xl font-black text-slate-800">{totalOrders}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <span className="text-slate-500 text-sm font-medium block mb-2">کاربران</span>
          <span className="text-2xl font-black text-slate-800">{totalUsers}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <span className="text-slate-500 text-sm font-medium block mb-2">مجموع فروش</span>
          <span className="text-lg font-black text-slate-800">{totalSales.toLocaleString("fa-IR")} ت</span>
        </div>
      </div>

      {/* دکمه مدیریت کاربران */}
      <Link href="/admin/users" className="flex items-center gap-3 bg-indigo-600 text-white p-4 rounded-2xl shadow-lg shadow-indigo-200 mb-8 hover:bg-indigo-700 transition-colors">
        <Shield size={24} />
        <div>
          <h2 className="font-bold text-lg">مدیریت کاربران و کارمندان</h2>
          <p className="text-indigo-100 text-xs mt-1">تعیین سطح دسترسی (مشتری، کارمند، مدیر)</p>
<Link href="/admin/tickets" className="flex items-center gap-3 bg-orange-500 text-white p-4 rounded-2xl shadow-lg shadow-orange-200 mb-8 hover:bg-orange-600 transition-colors">
  <MessageSquare size={24} />
  <div>
    <h2 className="font-bold text-lg">تیکت‌های پشتیبانی</h2>
    <p className="text-orange-100 text-xs mt-1">پاسخ به پیام‌های مشتریان</p>
  </div>
</Link>
        </div>
      </Link>

      <AdminSalesChart data={chartData} />
    </div>
  );
}
{/* دکمه مدیریت کدهای تخفیف */}
<Link href="/admin/coupons" className="flex items-center gap-3 bg-teal-600 text-white p-4 rounded-2xl shadow-lg shadow-teal-200 mb-8 hover:bg-teal-700 transition-colors">
  <TicketPercent size={24} />
  <div>
    <h2 className="font-bold text-lg">کدهای تخفیف</h2>
    <p className="text-teal-100 text-xs mt-1">ساخت کد تخفیف برای کمپین‌های فروش</p>
  </div>
</Link>