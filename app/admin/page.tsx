import { prisma } from "../../lib/prisma";
import Link from "next/link";
import AdminProductForm from "../components/AdminProductForm";
import { Package, ShoppingCart, Users, DollarSign, ArrowLeft } from "lucide-react";

export default async function AdminDashboard() {
  // گرفتن آمار از دیتابیس
  const totalProducts = await prisma.product.count();
  const totalOrders = await prisma.order.count();
  const totalUsers = await prisma.user.count();
  
  // محاسبه مجموع فروش
  const salesAggregate = await prisma.order.aggregate({
    _sum: { total: true },
    where: { status: { contains: "پرداخت شده" } } // فقط سفارشات پرداخت شده
  });
  const totalSales = salesAggregate._sum.total || 0;

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      
      {/* هدر پنل */}
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-black text-slate-800">داشبورد مدیریت</h1>
        <Link href="/admin/orders" className="bg-blue-50 text-blue-700 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-blue-100 transition-colors flex items-center gap-2">
          <ShoppingCart size={18} />
          مدیریت سفارشات
        </Link>
      </div>

      {/* کارت‌های آماری */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
          <div className="flex justify-between items-start mb-4">
            <span className="text-slate-500 text-sm font-medium">کل محصولات</span>
            <div className="bg-blue-50 p-2 rounded-lg text-blue-600"><Package size={20} /></div>
          </div>
          <span className="text-2xl font-black text-slate-800">{totalProducts}</span>
        </div>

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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* فرم اضافه کردن محصول (کامپوننت کلاینت) */}
        <AdminProductForm />

        {/* یک باکس راهنما یا لینک سریع */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-2xl shadow-lg text-white h-fit">
          <h2 className="text-xl font-bold mb-4">راهنمای سریع</h2>
          <p className="text-sm text-blue-100 leading-relaxed mb-6">
            به پنل مدیریت خوش آمدید. از اینجا می‌توانید محصولات جدید را اضافه کنید، لینک عکس آن‌ها را تنظیم کنید و وضعیت سفارشات مشتریان را مدیریت کنید.
          </p>
          <Link href="/admin/orders" className="inline-flex items-center gap-2 bg-white text-blue-700 px-6 py-3 rounded-xl font-bold hover:bg-blue-50 transition-colors">
            مشاهده لیست سفارشات <ArrowLeft size={18} />
          </Link>
        </div>
      </div>

    </div>
  );
}
