import { prisma } from "../../lib/prisma";
import Link from "next/link";
import AdminSalesChart from "../components/AdminSalesChart";
import {
  Package,
  ShoppingCart,
  Users,
  DollarSign,
  Shield,
  MessageSquare,
  TicketPercent,
  CreditCard,
  Database,
  History,
  AlertTriangle,
  Eye,
  Star,
  Box
} from "lucide-react";
import { auth } from "../../auth";
import { redirect } from "next/navigation";

export default async function AdminDashboard() {
  const session = await auth();

  if (!session?.user) redirect("/login");

  if (session.user.role === "STAFF") redirect("/admin/orders");

  const totalProducts = await prisma.product.count();
  const totalOrders = await prisma.order.count();
  const totalUsers = await prisma.user.count();

  const lowStockCount = await prisma.product.count({
    where: {
      stock: { lte: 5 },
      isActive: true
    }
  });

  const salesAggregate = await prisma.order.aggregate({
    _sum: { total: true },
    where: {
      status: { contains: "پرداخت شده" }
    }
  });

  const totalSales = salesAggregate._sum.total ?? 0;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const recentOrders = await prisma.order.findMany({
    where: {
      createdAt: { gte: sevenDaysAgo },
      status: { contains: "پرداخت شده" }
    },
    select: {
      createdAt: true,
      total: true
    }
  });

  const chartData = [];

  const daysMap = [
    "یکشنبه",
    "دوشنبه",
    "سه‌شنبه",
    "چهارشنبه",
    "پنجشنبه",
    "جمعه",
    "شنبه"
  ];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);

    const dayTotal = recentOrders
      .filter(
        order =>
          order.createdAt.toDateString() === d.toDateString()
      )
      .reduce((sum, order) => sum + order.total, 0);

    chartData.push({
      name: daysMap[d.getDay()],
      total: dayTotal
    });
  }

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 mb-24" dir="rtl">

      <h1 className="text-2xl font-black text-slate-800 mb-8">
        داشبورد مدیریت
      </h1>

      {/* آمار کلی */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">

        <Link
          href="/admin/products"
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:border-blue-300 transition-colors"
        >
          <span className="text-slate-500 text-sm font-medium block mb-2">
            کل محصولات
          </span>
          <span className="text-2xl font-black text-slate-800">
            {totalProducts}
          </span>
        </Link>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <span className="text-slate-500 text-sm font-medium block mb-2">
            کل سفارشات
          </span>
          <span className="text-2xl font-black text-slate-800">
            {totalOrders}
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <span className="text-slate-500 text-sm font-medium block mb-2">
            کاربران
          </span>
          <span className="text-2xl font-black text-slate-800">
            {totalUsers}
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <span className="text-slate-500 text-sm font-medium block mb-2">
            مجموع فروش
          </span>
          <span className="text-lg font-black text-slate-800">
            {totalSales.toLocaleString("fa-IR")} ت
          </span>
        </div>

      </div>

      {/* هشدار موجودی کم */}
      {lowStockCount > 0 && (
        <Link
          href="/admin/inventory"
          className="flex items-center justify-between bg-red-50 border-2 border-red-200 p-4 rounded-2xl mb-8 hover:bg-red-100 transition-colors animate-pulse"
        >
          <div className="flex items-center gap-3 text-red-700">
            <AlertTriangle size={24} />
            <div>
              <h2 className="font-bold text-lg">
                هشدار موجودی انبار!
              </h2>
              <p className="text-sm text-red-600 mt-1">
                تعدادی از محصولات در آستانه اتمام موجودی هستند.
              </p>
            </div>
          </div>

          <div className="bg-red-500 text-white font-black px-4 py-2 rounded-xl">
            {lowStockCount} محصول
          </div>
        </Link>
      )}

      {/* دکمه‌های مدیریت */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">

        <Link
          href="/admin/users"
          className="flex items-center gap-3 bg-indigo-600 text-white p-4 rounded-2xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-colors"
        >
          <Shield size={24} />
          <div>
            <h2 className="font-bold text-lg">
              مدیریت کاربران
            </h2>
            <p className="text-indigo-100 text-xs mt-1">
              تعیین سطح دسترسی
            </p>
          </div>
        </Link>

        <Link
          href="/admin/tickets"
          className="flex items-center gap-3 bg-orange-500 text-white p-4 rounded-2xl shadow-lg shadow-orange-200 hover:bg-orange-600 transition-colors"
        >
          <MessageSquare size={24} />
          <div>
            <h2 className="font-bold text-lg">
              تیکت‌های پشتیبانی
            </h2>
            <p className="text-orange-100 text-xs mt-1">
              پاسخ به پیام‌های مشتریان
            </p>
          </div>
        </Link>

        <Link
          href="/admin/coupons"
          className="flex items-center gap-3 bg-teal-600 text-white p-4 rounded-2xl shadow-lg shadow-teal-200 hover:bg-teal-700 transition-colors"
        >
          <TicketPercent size={24} />
          <div>
            <h2 className="font-bold text-lg">
              کدهای تخفیف
            </h2>
            <p className="text-teal-100 text-xs mt-1">
              ساخت کد تخفیف برای کمپین‌ها
            </p>
          </div>
        </Link>

        {/* تراکنش‌های مالی */}
        <Link
          href="/admin/transactions"
          className="flex items-center gap-3 bg-slate-700 text-white p-4 rounded-2xl shadow-lg shadow-slate-200 hover:bg-slate-800 transition-colors"
        >
          <CreditCard size={24} />
          <div>
            <h2 className="font-bold text-lg">
              تراکنش‌های مالی
            </h2>
            <p className="text-slate-300 text-xs mt-1">
              مشاهده وضعیت پرداخت‌های مشتریان
            </p>
          </div>
        </Link>

        {/* پنل بازاریابی */}
        <Link
          href="/admin/marketing"
          className="flex items-center gap-3 bg-rose-600 text-white p-4 rounded-2xl shadow-lg shadow-rose-200 hover:bg-rose-700 transition-colors"
        >
          <MessageSquare size={24} />
          <div>
            <h2 className="font-bold text-lg">
              پنل بازاریابی
            </h2>
            <p className="text-rose-100 text-xs mt-1">
              ارسال پیامک به دسته‌های مختلف مشتریان
            </p>
          </div>
        </Link>

        {/* مدیریت انبار */}
        <Link
          href="/admin/inventory"
          className="flex items-center gap-3 bg-amber-600 text-white p-4 rounded-2xl shadow-lg shadow-amber-200 hover:bg-amber-700 transition-colors"
        >
          <Box size={24} />
          <div>
            <h2 className="font-bold text-lg">
              مدیریت انبار
            </h2>
            <p className="text-amber-100 text-xs mt-1">
              شارژ کالا و مشاهده تاریخچه ورود و خروج
            </p>
          </div>
        </Link>

        {/* پشتیبان‌گیری */}
        <Link
          href="/admin/backup"
          className="flex items-center gap-3 bg-gray-800 text-white p-4 rounded-2xl shadow-lg shadow-gray-300 hover:bg-gray-900 transition-colors"
        >
          <Database size={24} />
          <div>
            <h2 className="font-bold text-lg">
              پشتیبان‌گیری
            </h2>
            <p className="text-gray-300 text-xs mt-1">
              دانلود نسخه کامل اطلاعات
            </p>
          </div>
        </Link>

        {/* تاریخچه فعالیت‌ها */}
        <Link
          href="/admin/logs"
          className="flex items-center gap-3 bg-slate-500 text-white p-4 rounded-2xl shadow-lg shadow-slate-200 hover:bg-slate-600 transition-colors"
        >
          <History size={24} />
          <div>
            <h2 className="font-bold text-lg">
              تاریخچه فعالیت‌ها
            </h2>
            <p className="text-slate-200 text-xs mt-1">
              مشاهده اقدامات مدیران
            </p>
          </div>
        </Link>

        {/* تحلیل رفتار کاربران */}
        <Link
          href="/admin/analytics"
          className="flex items-center gap-3 bg-cyan-600 text-white p-4 rounded-2xl shadow-lg shadow-cyan-200 hover:bg-cyan-700 transition-colors"
        >
          <Eye size={24} />
          <div>
            <h2 className="font-bold text-lg">
              تحلیل رفتار کاربران
            </h2>
            <p className="text-cyan-100 text-xs mt-1">
              مشاهده پربازدیدترین محصولات
            </p>
          </div>
        </Link>

        {/* بازخوردهای مشتریان */}
        <Link
          href="/admin/surveys"
          className="flex items-center gap-3 bg-yellow-500 text-white p-4 rounded-2xl shadow-lg shadow-yellow-200 hover:bg-yellow-600 transition-colors"
        >
          <Star size={24} />
          <div>
            <h2 className="font-bold text-lg">
              بازخوردهای مشتریان
            </h2>
            <p className="text-yellow-100 text-xs mt-1">
              مشاهده رضایت و نظرات پس از خرید
            </p>
          </div>
        </Link>

      </div>

      {/* نمودار فروش */}
      <AdminSalesChart data={chartData} />

    </div>
  );
}