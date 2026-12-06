import { prisma } from "../../lib/prisma";
import Link from "next/link";
import AdminSalesChart from "../components/AdminSalesChart";
import { Package, ShoppingCart, Users, DollarSign, ArrowLeft } from "lucide-react";

export default async function AdminDashboard() {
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
    const dayTotal = recentOrders
      .filter(order => order.createdAt.toDateString() === d.toDateString())
      .reduce((sum, order) => sum + order.total, 0);
    chartData.push({ name: daysMap[d.getDay()], total: dayTotal });
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-black text-slate-800">داشبورد مدیریت</h1>
      </div>

      {/* کارت‌های آماری */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Link href="/admin/products" className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between hover:border-blue-300 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <span className="text-slate-500 text-sm font-medium">کل محصولات</span>
            <div className="bg-blue-50 p-2 rounded-lg text-blue-600"><Package size={20} /></div>
          </div>
          <span className="text-2xl font-black text-slate-800">{totalProducts}</span>
        </Link>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <span className="text-slate-500 text-sm font-medium">کل سفارشات</span>
            <div className="bg-orange-50 p-2 rounded-lg text-orange-600"><ShoppingCart size={20} /></div>
          </div>
          <span className="text-2xl font-black text-slate-800">{totalOrders}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <span className="text-slate-500 text-sm font-medium">کاربران</span>
            <div className="bg-green-50 p-2 rounded-lg text-green-600"><Users size={20} /></div>
          </div>
          <span className="text-2xl font-black text-slate-800">{totalUsers}</span>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <span className="text-slate-500 text-sm font-medium">مجموع فروش</span>
            <div className="bg-purple-50 p-2 rounded-lg text-purple-600"><DollarSign size={20} /></div>
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black text-slate-800">{totalSales.toLocaleString("fa-IR")}</span>
            <span className="text-xs text-slate-400">تومان</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 mb-8">
        <AdminSalesChart data={chartData} />
      </div>
    </div>
  );
}
