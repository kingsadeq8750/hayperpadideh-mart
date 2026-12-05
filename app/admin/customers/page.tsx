import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight, User, Mail, ShoppingBag, Search, Tag, Download, Crown, AlertTriangle, Sparkles } from "lucide-react";
import BulkSmsButton from "../../components/BulkSmsButton";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string, segment?: string }> }) {
  const params = await searchParams;
  const search = params.q || "";
  const segment = params.segment || "all"; // all, vip, at-risk, new

  const whereClause: any = {};
  if (search) {
    whereClause.OR = [
      { name: { contains: search } },
      { email: { contains: search } }
    ];
  }

  let users = await prisma.user.findMany({
    where: whereClause,
    include: {
      orders: {
        orderBy: { createdAt: "desc" }
      }
    },
  });

  // محاسبه RFM برای هر کاربر
  const enrichedUsers = users.map(user => {
    const paidOrders = user.orders.filter(o => o.status.includes("پرداخت شده"));
    const totalSpent = paidOrders.reduce((sum, order) => sum + order.total, 0);
    const orderCount = paidOrders.length;
    
    const lastOrderDate = paidOrders[0]?.createdAt;
    const daysSinceLastOrder = lastOrderDate 
      ? Math.floor((new Date().getTime() - new Date(lastOrderDate).getTime()) / (1000 * 3600 * 24)) 
      : 9999;

    // تعریف سگمنت‌ها
    let segmentType = "عادی";
    let segmentColor = "bg-slate-100 text-slate-600";
    let icon = null;

    if (orderCount >= 3 || totalSpent > 500000) {
      segmentType = "VIP";
      segmentColor = "bg-yellow-100 text-yellow-700 border-yellow-200";
      icon = <Crown size={12} />;
    } else if (daysSinceLastOrder > 30 && daysSinceLastOrder !== 9999) {
      segmentType = "در خطر";
      segmentColor = "bg-red-100 text-red-700 border-red-200";
      icon = <AlertTriangle size={12} />;
    } else if (orderCount === 1 && daysSinceLastOrder <= 7) {
      segmentType = "جدید";
      segmentColor = "bg-green-100 text-green-700 border-green-200";
      icon = <Sparkles size={12} />;
    }

    return { ...user, totalSpent, orderCount, segmentType, segmentColor, icon, daysSinceLastOrder };
  });

  // فیلتر بر اساس دسته‌بندی انتخابی
  let filteredUsers = enrichedUsers;
  if (segment === "vip") filteredUsers = enrichedUsers.filter(u => u.segmentType === "VIP");
  if (segment === "at-risk") filteredUsers = enrichedUsers.filter(u => u.segmentType === "در خطر");
  if (segment === "new") filteredUsers = enrichedUsers.filter(u => u.segmentType === "جدید");

  const segmentNames: Record<string, string> = {
    all: "همه مشتریان", vip: "مشتریان وفادار (VIP)", "at-risk": "در خطر از دست رفتن", new: "مشتریان جدید"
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
            <h1 className="text-2xl font-black text-slate-800">هوش تجاری مشتریان (CRM)</h1>
            <p className="text-sm text-slate-500">تحلیل رفتار خرید و بازاریابی هدفمند</p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <a 
            href="/api/customers/export" 
            download
            className="flex-1 md:flex-none justify-center bg-green-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-green-700 transition-colors flex items-center gap-2 shadow-lg shadow-green-200"
          >
            <Download size={18} /> خروجی اکسل
          </a>
          {/* دکمه پیامک انبوه */}
          <div className="flex-1 md:flex-none">
            <BulkSmsButton count={filteredUsers.length} segmentName={segmentNames[segment]} />
          </div>
        </div>
      </div>

      {/* تب‌های فیلتر سگمنت */}
      <div className="flex overflow-x-auto gap-2 mb-6 pb-2 scrollbar-hide">
        {Object.entries(segmentNames).map(([key, name]) => (
          <Link 
            key={key} 
            href={`/admin/customers?segment=${key}${search ? `&q=${search}` : ''}`}
            className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${
              segment === key 
                ? "bg-slate-800 text-white border-slate-800" 
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {name}
          </Link>
        ))}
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
        {filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-slate-500">هیچ مشتری در این دسته یافت نشد.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredUsers.map((user) => (
              <Link 
                href={`/admin/customers/${user.id}`} 
                key={user.id}
                className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 hover:bg-slate-50 transition-colors gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="bg-blue-50 text-blue-600 p-3 rounded-full relative">
                    <User size={24} />
                    {user.segmentType === "VIP" && (
                      <span className="absolute -top-1 -right-1 bg-yellow-400 text-yellow-900 p-1 rounded-full"><Crown size={10} /></span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                      {user.name || "کاربر بدون نام"}
                      {user.segmentType !== "عادی" && (
                        <span className={`text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1 border ${user.segmentColor}`}>
                          {user.icon} {user.segmentType}
                        </span>
                      )}
                    </h3>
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

                <div className="flex items-center gap-4 bg-slate-50 md:bg-transparent p-3 md:p-0 rounded-xl w-full md:w-auto justify-between md:justify-end">
                  <div className="text-center">
                    <span className="block text-[10px] text-slate-400 mb-1">آخرین خرید</span>
                    <span className="font-bold text-xs text-slate-700">
                      {user.daysSinceLastOrder === 9999 ? "بدون خرید" : `${user.daysSinceLastOrder} روز پیش`}
                    </span>
                  </div>
                  <div className="text-center border-r border-slate-200 pr-4">
                    <span className="block text-[10px] text-slate-400 mb-1">تعداد سفارش</span>
                    <span className="font-bold text-sm text-slate-700 flex items-center justify-center gap-1">
                      <ShoppingBag size={14} className="text-orange-500" />
                      {user.orderCount.toLocaleString("fa-IR")}
                    </span>
                  </div>
                  <div className="text-center border-r border-slate-200 pr-4">
                    <span className="block text-[10px] text-slate-400 mb-1">مجموع خرید</span>
                    <span className="font-bold text-sm text-green-600">
                      {user.totalSpent.toLocaleString("fa-IR")}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
