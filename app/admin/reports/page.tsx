import { prisma } from "../../../lib/prisma";
import AdminBarChart from "../../components/AdminBarChart";
import Link from "next/link";
import { ArrowRight, BarChart3, Users, ShoppingBag, CreditCard } from "lucide-react";

export default async function SalesReportPage() {
  // ۱. دریافت تمام سفارشات (برای محاسبات)
  const allOrders = await prisma.order.findMany({
    where: { status: { contains: "پرداخت شده" } },
    orderBy: { createdAt: "asc" }
  });

  // ۲. محاسبات آمار کلی
  const totalSales = allOrders.reduce((sum, order) => sum + order.total, 0);
  const totalOrdersCount = allOrders.length;

  // ۳. محاسبات مشتریان (تکرار سفارش)
  const customerOrders: Record<string, number> = {};
  allOrders.forEach(order => {
    const id = order.userId || order.phone; // اگر لاگین نکرده بود، با شماره تماس تشخیص بده
    customerOrders[id] = (customerOrders[id] || 0) + 1;
  });

  const customers = Object.values(customerOrders);
  const uniqueCustomersCount = customers.length;
  const avgOrdersPerCustomer = uniqueCustomersCount > 0 ? (totalOrdersCount / uniqueCustomersCount).toFixed(1) : 0;

  // دسته‌بندی مشتریان
  const oneOrder = customers.filter(c => c === 1).length;
  const twoOrders = customers.filter(c => c === 2).length;
  const threeOrders = customers.filter(c => c === 3).length;
  const fourOrders = customers.filter(c => c === 4).length;
  const fivePlusOrders = customers.filter(c => c >= 5).length;

  // ۴. آماده‌سازی داده‌های نمودار (۳۰ روز اخیر)
  const chartData = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    
    const dayOrders = allOrders.filter(o => o.createdAt.toDateString() === d.toDateString());
    const dayTotal = dayOrders.reduce((sum, o) => sum + o.total, 0);

    chartData.push({
      date: d.toLocaleDateString('fa-IR', { month: 'numeric', day: 'numeric' }),
      total: dayTotal,
      count: dayOrders.length
    });
  }

  // کامپوننت نوار پیشرفت
  const ProgressBar = ({ label, count, total, color }: { label: string, count: number, total: number, color: string }) => {
    const percent = total > 0 ? Math.round((count / total) * 100) : 0;
    return (
      <div className="mb-4">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-slate-600 font-medium">{label}</span>
          <span className="text-slate-800 font-bold">{count.toLocaleString("fa-IR")} <span className="text-xs text-slate-400 font-normal">({percent}%)</span></span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2.5">
          <div className={`h-2.5 rounded-full ${color}`} style={{ width: `${percent}%` }}></div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      
      {/* هدر صفحه */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800">گزارش فروش</h1>
          <p className="text-sm text-slate-500">همه مبالغ‌ها به تومان است</p>
        </div>
      </div>

      {/* کارت‌های بالای صفحه */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 text-slate-500 mb-2">
            <CreditCard size={18} className="text-blue-500" />
            <span className="text-sm font-medium">کل فروش</span>
          </div>
          <span className="text-xl font-black text-slate-800">{totalSales.toLocaleString("fa-IR")} <span className="text-xs font-normal text-slate-400">تومان</span></span>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 text-slate-500 mb-2">
            <ShoppingBag size={18} className="text-orange-500" />
            <span className="text-sm font-medium">کل سفارشات</span>
          </div>
          <span className="text-xl font-black text-slate-800">{totalOrdersCount.toLocaleString("fa-IR")} <span className="text-xs font-normal text-slate-400">سفارش</span></span>
        </div>
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 col-span-2 md:col-span-1">
          <div className="flex items-center gap-3 text-slate-500 mb-2">
            <Users size={18} className="text-green-500" />
            <span className="text-sm font-medium">مشتریان</span>
          </div>
          <span className="text-xl font-black text-slate-800">{uniqueCustomersCount.toLocaleString("fa-IR")} <span className="text-xs font-normal text-slate-400">نفر</span></span>
        </div>
      </div>

      {/* بخش نمودار */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mb-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="text-blue-500" />
            نمودار فروش ۳۰ روز گذشته
          </h2>
        </div>
        <AdminBarChart data={chartData} />
      </div>

      {/* بخش مشتریان */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
          <h2 className="text-lg font-bold text-slate-800">تکرار سفارش مشتریان</h2>
          <span className="text-sm text-slate-500">میانگین: <span className="font-bold text-blue-600">{avgOrdersPerCustomer}</span> سفارش</span>
        </div>
        
        <ProgressBar label="مشتریان با ۱ سفارش" count={oneOrder} total={uniqueCustomersCount} color="bg-blue-500" />
        <ProgressBar label="مشتریان با ۲ سفارش" count={twoOrders} total={uniqueCustomersCount} color="bg-indigo-400" />
        <ProgressBar label="مشتریان با ۳ سفارش" count={threeOrders} total={uniqueCustomersCount} color="bg-purple-400" />
        <ProgressBar label="مشتریان با ۴ سفارش" count={fourOrders} total={uniqueCustomersCount} color="bg-pink-400" />
        <ProgressBar label="مشتریان با ۵ سفارش و بیشتر" count={fivePlusOrders} total={uniqueCustomersCount} color="bg-rose-500" />
      </div>

    </div>
  );
}
