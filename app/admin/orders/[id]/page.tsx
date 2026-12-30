
import { prisma } from "../../../../lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Phone, MapPin } from "lucide-react";
import OrderDetailActions from "../../../components/OrderDetailActions";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const orderId = Number(id);

  if (!Number.isSafeInteger(orderId) || orderId <= 0) notFound();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });

  if (!order) notFound();

  const items = Array.isArray(order.items) ? order.items : [];

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/orders"
          className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors"
        >
          <ArrowRight size={20} />
        </Link>

        <div>
          <h1 className="text-2xl font-black text-slate-800">
            جزئیات سفارش
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            فاکتور شماره {order.id}
          </p>
        </div>

        <div className="mr-auto">
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
            order.status === "جدید"
              ? "bg-pink-100 text-pink-700"
              : order.status === "لغو شده"
                ? "bg-red-100 text-red-700"
                : "bg-green-100 text-green-700"
          }`}>
            {order.status}
          </span>
        </div>
      </div>

      <div className="bg-slate-100 rounded-2xl p-5 mb-6">
        <h3 className="font-bold text-slate-800 mb-3">فاکتور</h3>

        {order.customerNotes && (
          <div className="bg-white p-3 rounded-xl mb-4 border border-slate-200 text-sm text-slate-600 shadow-sm">
            <span className="text-xs text-slate-400 block mb-1">
              توضیحات مشتری:
            </span>
            {order.customerNotes}
          </div>
        )}

        <div className="space-y-3 mb-4">
          {items.map((item: any, idx: number) => (
            <div
              key={idx}
              className="flex justify-between items-center text-sm bg-white p-2 rounded-lg"
            >
              <span className="font-bold text-slate-700">
                {item.name}{" "}
                <span className="text-xs text-slate-400">
                  ×{item.quantity}
                </span>
              </span>
              <span className="font-bold text-slate-600">
                {(item.price * item.quantity).toLocaleString("fa-IR")} ت
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
          <span className="text-sm text-slate-500">جمع کل:</span>
          <span className="font-black text-lg text-slate-800">
            {order.total.toLocaleString("fa-IR")} تومان
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 mb-6">
        <h3 className="font-bold text-slate-800 mb-3">
          وضعیت پرداخت
        </h3>

        <p className="text-sm text-slate-600">
          روش پرداخت:{" "}
          {order.paymentMethod === "CASH" ? "نقدی" : "آنلاین"}
        </p>

        <p className={`text-sm font-bold mt-2 ${
          order.paymentStatus === "PAID"
            ? "text-green-600"
            : "text-red-600"
        }`}>
          {order.paymentStatus === "PAID"
            ? "پرداخت شده"
            : order.paymentStatus === "PENDING"
              ? "در انتظار پرداخت"
              : "پرداخت نشده"}
        </p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 mb-6">
        <h3 className="font-bold text-slate-800 mb-3">
          اطلاعات مشتری
        </h3>

        <div className="space-y-3 text-sm text-slate-600">
          <p className="flex items-center gap-2">
            <Phone size={16} className="text-slate-400" />
            {order.phone}
          </p>
          <p className="flex items-start gap-2">
            <MapPin size={16} className="text-slate-400 mt-0.5" />
            {order.address}
          </p>
        </div>
      </div>

      <OrderDetailActions
        orderId={order.id}
        currentStatus={order.status}
        paymentMethod={order.paymentMethod}
        paymentStatus={order.paymentStatus}
        address={order.address}
      />
    </div>
  );
}
