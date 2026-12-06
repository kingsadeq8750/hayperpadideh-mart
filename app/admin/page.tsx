import { prisma } from "../../lib/prisma";
import Link from "next/link";
import AdminSalesChart from "../components/AdminSalesChart";
import { Package, ShoppingCart, Users, DollarSign } from "lucide-react";
import { auth } from "../../auth";
import { redirect } from "next/navigation";

export default async function AdminDashboard() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  
  // اگر کارمند بود، به صفحه سفارشات برود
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
      <h1 className="text-2xl font-black text-slate-800 mb-8">داشبورد مدیریت</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Link href="/admin/products" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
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
      <AdminSalesChart data={chartData} />
    </div>
  );
}
