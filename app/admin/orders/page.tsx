import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, ChevronLeft, PackageCheck } from "lucide-react";
import OrderNotifier from "../../components/OrderNotifier";

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const params = await searchParams;
  const tab = params.tab || "new"; 

  const whereClause: any = {};
  if (tab === "new") whereClause.status = "جدید";
  else whereClause.status = { not: "جدید" };

  const orders = await prisma.order.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <OrderNotifier />

      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
            <ArrowRight size={20} />
          </Link>
          <h1 className="text-2xl font-black text-slate-800">سفارش‌گیری</h1>
        </div>
      </div>

      <div className="flex w-full bg-slate-200 p-1.5 rounded-2xl mb-6 shadow-inner">
        <Link href="/admin/orders?tab=new" className={`flex-1 text-center py-3 rounded-xl text-sm font-bold transition-all duration-300 ${tab === 'new' ? 'bg-white shadow-md text-pink-600 scale-[1.02]' : 'text-slate-500 hover:text-slate-700'}`}>
          سفارشات جدید
        </Link>
        <Link href="/admin/orders?tab=reviewed" className={`flex-1 text-center py-3 rounded-xl text-sm font-bold transition-all duration-300 ${tab === 'reviewed' ? 'bg-white shadow-md text-green-600 scale-[1.02]' : 'text-slate-500 hover:text-slate-700'}`}>
          بررسی شده
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-3xl border border-slate-100 text-slate-500 flex flex-col items-center shadow-sm">
          <PackageCheck size={56} className="text-slate-200 mb-4" />
          <p className="font-bold text-lg">هیچ سفارشی در این بخش وجود ندارد.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link 
              href={`/admin/orders/${order.id}`} 
              key={order.id} 
              className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex justify-between items-center hover:shadow-md hover:border-blue-200 transition-all group"
            >
              <div>
                <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2 group-hover:text-blue-600 transition-colors">
                  {order.customerName}
                  <span className="text-[10px] font-normal bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">#{order.id}</span>
                </h2>
                <p className="text-sm text-slate-500 mt-2 flex items-center gap-1">
                  <MapPin size={14} className="text-slate-400"/> {order.address.substring(0, 40)}...
                </p>
                <div className="flex gap-4 mt-3 text-xs text-slate-400 font-bold">
                  <span className="flex items-center gap-1"><Clock size={14}/> {new Date(order.createdAt).toLocaleTimeString("fa-IR", {hour: '2-digit', minute:'2-digit'})}</span>
                  <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded-md">{order.total.toLocaleString("fa-IR")} تومان</span>
                </div>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-full text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                <ChevronLeft size={24} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}