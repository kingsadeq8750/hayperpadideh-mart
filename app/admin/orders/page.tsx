import { prisma } from "../../../lib/prisma";
import OrderActions from "../../components/OrderActions";
import Link from "next/link";
import { ArrowRight, Search, FileText, MapPin, Phone } from "lucide-react";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ q?: string, status?: string }> }) {
  const params = await searchParams;
  const search = params.q || "";
  const statusFilter = params.status || "";

  const whereClause: any = {};
  if (search) {
    whereClause.OR = [
      { customerName: { contains: search } },
      { phone: { contains: search } },
      { id: isNaN(Number(search)) ? undefined : Number(search) }
    ].filter(Boolean);
  }
  if (statusFilter) {
    whereClause.status = statusFilter;
  }

  const orders = await prisma.order.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
  });

  const statusTabs = ["همه", "در حال بررسی", "در حال آماده‌سازی", "ارسال شده", "تحویل داده شده", "لغو شده"];

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <h1 className="text-2xl font-black text-slate-800">مدیریت سفارشات</h1>
      </div>

      <form className="mb-6 relative max-w-md">
        <input 
          type="text" 
          name="q"
          defaultValue={search}
          placeholder="جستجوی نام، شماره تماس یا کد سفارش..."
          className="w-full bg-white border border-slate-200 rounded-xl py-3 pr-10 pl-4 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 shadow-sm"
        />
        <Search className="absolute right-3 top-3.5 text-slate-400" size={18} />
        <button type="submit" className="hidden">جستجو</button>
      </form>

      <div className="flex overflow-x-auto gap-2 mb-6 pb-2 scrollbar-hide">
        {statusTabs.map((tab) => {
          const isActive = statusFilter === (tab === "همه" ? "" : tab);
          const url = tab === "همه" ? (search ? `?q=${search}` : "") : `?status=${tab}${search ? `&q=${search}` : ''}`;
          return (
            <Link 
              key={tab} 
              href={`/admin/orders${url}`}
              className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${
                isActive ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab}
            </Link>
          );
        })}
      </div>

      {orders.length === 0 ? (
        <div className="text-center p-10 bg-white rounded-xl border border-slate-100">هیچ سفارشی یافت نشد.</div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-4 md:p-6 rounded-2xl shadow-sm border border-slate-100">
              <div className="flex flex-wrap justify-between items-start gap-2 mb-4 border-b border-slate-50 pb-3">
                <div>
                  <h2 className="font-bold text-slate-800 flex items-center gap-2">
                    {order.customerName}
                    <span className="text-xs font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">#{order.id}</span>
                  </h2>
                  <p className="text-sm text-slate-500 mt-1 flex items-center gap-1"><Phone size={14}/> {order.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    order.status.includes("پرداخت شده") || order.status.includes("تحویل") ? "bg-green-100 text-green-700" : 
                    order.status.includes("ارسال") ? "bg-blue-100 text-blue-700" : 
                    order.status.includes("لغو") ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"
                  }`}>
                    {order.status}
                  </span>
                  <Link href={`/admin/orders/${order.id}/invoice`} className="bg-slate-100 text-slate-700 px-3 py-1 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors flex items-center gap-1">
                    <FileText size={14} /> فاکتور
                  </Link>
                </div>
              </div>
              
              <p className="text-sm text-slate-600 mb-4 bg-slate-50 p-2 rounded-lg flex items-start gap-2">
                <MapPin size={16} className="text-slate-400 mt-0.5 shrink-0"/> {order.address}
              </p>
              
              <div className="mb-2">
                <ul className="text-sm text-slate-700 space-y-1 pr-4 list-disc marker:text-blue-500">
                  {(order.items as any[])?.map((item: any, idx: number) => (
                    <li key={idx}>{item.name} <span className="text-slate-400 text-xs">({item.quantity} عدد)</span></li>
                  ))}
                </ul>
              </div>
              
              <div className="flex justify-between items-center mt-4">
                <span className="text-xs text-slate-400">
                  {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                </span>
                <span className="font-extrabold text-green-600">
                  {order.total.toLocaleString("fa-IR")} تومان
                </span>
              </div>

              {/* کامپوننت تغییر وضعیت و درخواست پیک */}
              <OrderActions 
                orderId={order.id} 
                currentStatus={order.status} 
                currentTrackingCode={order.trackingCode} 
                address={order.address} 
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
