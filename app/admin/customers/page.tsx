import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight, User, Mail, Phone, ShoppingBag } from "lucide-react";

export default async function CustomersPage() {
  // گرفتن تمام کاربران به همراه سفارشاتشان
  const users = await prisma.user.findMany({
    include: {
      orders: {
        where: { status: { contains: "پرداخت شده" } },
        select: { total: true }
      }
    },
    orderBy: { id: "desc" }
  });

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      
      {/* هدر صفحه */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800">لیست مشتریان (CRM)</h1>
          <p className="text-sm text-slate-500">مدیریت کاربران و سابقه خرید آن‌ها</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {users.length === 0 ? (
          <div className="p-10 text-center text-slate-500">هیچ مشتری ثبت‌نام نکرده است.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {users.map((user) => {
              // محاسبه مجموع خرید و تعداد سفارشات
              const totalSpent = user.orders.reduce((sum, order) => sum + order.total, 0);
              const orderCount = user.orders.length;

              return (
                <Link 
                  href={`/admin/customers/${user.id}`} 
                  key={user.id}
                  className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 hover:bg-slate-50 transition-colors gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-blue-50 text-blue-600 p-3 rounded-full">
                      <User size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{user.name || "کاربر بدون نام"}</h3>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                        <span className="flex items-center gap-1"><Mail size={12} /> {user.email}</span>
                        {user.role === "ADMIN" && <span className="bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full text-[10px] font-bold">مدیر</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 bg-slate-50 md:bg-transparent p-3 md:p-0 rounded-xl w-full md:w-auto justify-between md:justify-end">
                    <div className="text-center">
                      <span className="block text-xs text-slate-400 mb-1">تعداد سفارش</span>
                      <span className="font-bold text-slate-700 flex items-center justify-center gap-1">
                        <ShoppingBag size={14} className="text-orange-500" />
                        {orderCount.toLocaleString("fa-IR")}
                      </span>
                    </div>
                    <div className="text-center pl-4 md:border-r md:border-slate-200">
                      <span className="block text-xs text-slate-400 mb-1">مجموع خرید</span>
                      <span className="font-bold text-green-600">
                        {totalSpent.toLocaleString("fa-IR")} <span className="text-[10px] font-normal text-slate-500">تومان</span>
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
