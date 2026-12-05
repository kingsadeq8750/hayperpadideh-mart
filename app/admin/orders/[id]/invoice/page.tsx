import { prisma } from "../../../../../lib/prisma";
import { notFound } from "next/navigation";
import PrintButton from "../../../../components/PrintButton";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id: Number(id) } });

  if (!order) notFound();

  const items = order.items as any[];

  return (
    <div className="bg-white min-h-screen p-8 max-w-3xl mx-auto" dir="rtl">
      
      {/* دکمه پرینت (در زمان چاپ مخفی می‌شود) */}
      <div className="print:hidden mb-8">
        <PrintButton />
      </div>

      {/* هدر فاکتور */}
      <div className="flex justify-between items-start border-b-2 border-slate-800 pb-6 mb-6">
        <div>
          <h1 className="text-3xl font-black text-slate-800 mb-2">فاکتور فروش</h1>
          <p className="text-sm text-slate-500">فروشگاه هایپر پدیده</p>
        </div>
        <div className="text-left text-sm text-slate-600">
          <p><span className="font-bold">شماره فاکتور:</span> {order.id}</p>
          <p><span className="font-bold">تاریخ:</span> {new Date(order.createdAt).toLocaleDateString("fa-IR")}</p>
          <p><span className="font-bold">وضعیت:</span> {order.status}</p>
          {order.trackingCode && <p><span className="font-bold">کد رهگیری:</span> {order.trackingCode}</p>}
        </div>
      </div>

      {/* اطلاعات مشتری */}
      <div className="mb-8 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <h2 className="font-bold text-slate-800 mb-2">مشخصات خریدار:</h2>
        <p className="text-sm text-slate-700"><span className="font-bold">نام:</span> {order.customerName}</p>
        <p className="text-sm text-slate-700"><span className="font-bold">تلفن:</span> {order.phone}</p>
        <p className="text-sm text-slate-700"><span className="font-bold">آدرس:</span> {order.address}</p>
      </div>

      {/* جدول اقلام */}
      <table className="w-full text-sm text-right mb-8">
        <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
          <tr>
            <th className="py-3 px-4 font-bold">شرح کالا</th>
            <th className="py-3 px-4 font-bold text-center">تعداد</th>
            <th className="py-3 px-4 font-bold text-left">قیمت واحد</th>
            <th className="py-3 px-4 font-bold text-left">مجموع</th>
          </tr>
        </thead>
        <tbody>
          {items?.map((item, idx) => (
            <tr key={idx} className="border-b border-slate-100">
              <td className="py-3 px-4">{item.name}</td>
              <td className="py-3 px-4 text-center">{item.quantity}</td>
              <td className="py-3 px-4 text-left">{item.price.toLocaleString("fa-IR")}</td>
              <td className="py-3 px-4 text-left">{(item.price * item.quantity).toLocaleString("fa-IR")}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* جمع کل */}
      <div className="flex justify-end border-t-2 border-slate-800 pt-4">
        <div className="text-lg">
          <span className="font-bold text-slate-600 ml-4">مبلغ قابل پرداخت:</span>
          <span className="font-black text-slate-900">{order.total.toLocaleString("fa-IR")} تومان</span>
        </div>
      </div>

      {/* فوتر */}
      <div className="mt-16 text-center text-xs text-slate-400 border-t border-slate-200 pt-4">
        از خرید شما سپاسگزاریم. هایپر پدیده - تازه‌ترین‌ها با بهترین کیفیت
      </div>

    </div>
  );
}
