import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight, User, Mail, ShoppingBag, Search, Tag, Download } from "lucide-react";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const params = await searchParams;
  const search = params.q || "";

  const whereClause: any = {};
  if (search) {
    whereClause.OR = [
      { name: { contains: search } },
      { email: { contains: search } }
    ];
  }

  const users = await prisma.user.findMany({
    where: whereClause,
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
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
            <ArrowRight size={20} />
          </Link>
          <div>
            <h1 className="text-2xl font-black text-slate-800">لیست مشتریان (CRM)</h1>
            <p className="text-sm text-slate-500">مدیریت کاربران و سابقه خرید آن‌ها</p>
          </div>
        </div>

        {/* دکمه خروجی اکسل */}
        <a 
          href="/api/customers/export" 
          download
          className="bg-green-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-green-700 transition-colors flex items-center gap-2 shadow-lg shadow-green-200"
        >
          <Download size={18} />
          دانلود لیست (Excel)
        </a>
      </div>

      {/* نوار جستجو */}
      <form className="mb-6 relative max-w-md">
        <input 
          type="text" 
          name="q"
          defaultValue={search}
          placeholder="جستجوی نام یا ایمیل مشتری..."
          className="w-full bg-white border border-slate-200 rounded-xl py-3 pr-10 pl-4 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 shadow-sm"
        />
        <Search className="absolute right-3 top-3.5 text-slate-400" size={18} />
        <button type="submit" className="hidden">جستجو</button>
      </form>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {users.length === 0 ? (
          <div className="p-10 text-center text-slate-500">هیچ مشتری یافت نشد.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {users.map((user) => {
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
                      </div>
                      
                      {user.tags && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {user.tags.split(',').map((tag, idx) => (
                            <span key={idx} className="bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 border border-slate-200">
                              <Tag size={10} /> {tag.trim()}
                            </span>
                          ))}
                        </div>
                      )}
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
