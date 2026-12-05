import { prisma } from "../../../lib/prisma";
import AdminBarChart from "../../components/AdminBarChart";
import AdminTopProducts from "../../components/AdminTopProducts";
import Link from "next/link";
import { ArrowRight, BarChart3, Users, ShoppingBag, CreditCard, Download, PieChart as PieIcon } from "lucide-react";

export default async function SalesReportPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const params = await searchParams;
  const range = params.range || "30days"; // today, 7days, 30days

  // محاسبه تاریخ شروع بر اساس فیلتر
  const startDate = new Date();
  if (range === "today") {
    startDate.setHours(0, 0, 0, 0);
  } else if (range === "7days") {
    startDate.setDate(startDate.getDate() - 7);
  } else {
    startDate.setDate(startDate.getDate() - 30);
  }

  const allOrders = await prisma.order.findMany({
    where: { 
      status: { contains: "پرداخت شده" },
      createdAt: { gte: startDate }
    },
    orderBy: { createdAt: "asc" }
  });

  // ۱. محاسبات آمار کلی
  const totalSales = allOrders.reduce((sum, order) => sum + order.total, 0);
  const totalOrdersCount = allOrders.length;

  // ۲. محاسبات مشتریان
  const customerOrders: Record<string, number> = {};
  allOrders.forEach(order => {
    const id = order.userId || order.phone;
    customerOrders[id] = (customerOrders[id] || 0) + 1;
  });

  const customers = Object.values(customerOrders);
  const uniqueCustomersCount = customers.length;
  const avgOrdersPerCustomer = uniqueCustomersCount > 0 ? (totalOrdersCount / uniqueCustomersCount).toFixed(1) : 0;

  const oneOrder = customers.filter(c => c === 1).length;
  const twoOrders = customers.filter(c => c === 2).length;
  const threeOrders = customers.filter(c => c === 3).length;
  const fourOrders = customers.filter(c => c === 4).length;
  const fivePlusOrders = customers.filter(c => c >= 5).length;

  // ۳. استخراج پرفروش‌ترین محصولات (Top 5)
  const productSales: Record<string, number> = {};
  allOrders.forEach(order => {
    const items = order.items as any[];
    if (items && Array.isArray(items)) {
      items.forEach(item => {
        const name = item.name;
        const qty = item.quantity || 1;
        productSales[name] = (productSales[name] || 0) + qty;
      });
    }
  });

  const topProducts = Object.entries(productSales)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  // ۴. آماده‌سازی داده‌های نمودار ستونی (بر اساس فیلتر)
  const chartData = [];
  const daysCount = range === "today" ? 1 : range === "7days" ? 7 : 30;
  
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    
    const dayOrders = allOrders.filter(o => new Date(o.createdAt).toDateString() === d.toDateString());
    const dayTotal = dayOrders.reduce((sum, o) => sum + o.total, 0);

    chartData.push({
      date: d.toLocaleDateString('fa-IR', { month: 'numeric', day: 'numeric' }),
      total: dayTotal,
      count: dayOrders.length
    });
  }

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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
            <ArrowRight size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-800">گزارش فروش</h1>
            <p className="text-sm text-slate-500">تحلیل داده‌های فروشگاه</p>
          </div>
        </div>

        <a 
          href="/api/reports/export" 
          download
          className="bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-green-700 transition-colors flex items-center gap-2 shadow-lg shadow-green-200"
        >
          <Download size={18} /> دانلود گزارش (Excel)
        </a>
      </div>

      {/* فیلترهای زمانی */}
      <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
        <Link href="/admin/reports?range=today" className={`px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${range === "today" ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>امروز</Link>
        <Link href="/admin/reports?range=7days" className={`px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${range === "7days" ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>۷ روز اخیر</Link>
        <Link href="/admin/reports?range=30days" className={`px-5 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${range === "30days" ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>۳۰ روز اخیر</Link>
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* بخش نمودار ستونی */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-6">
            <BarChart3 className="text-blue-500" />
            روند فروش
          </h2>
          <AdminBarChart data={chartData} />
        </div>

        {/* بخش نمودار پرفروش‌ها */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-6">
            <PieIcon className="text-indigo-500" />
            ۵ محصول پرفروش
          </h2>
          <AdminTopProducts data={topProducts} />
        </div>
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
