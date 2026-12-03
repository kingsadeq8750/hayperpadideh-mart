import { prisma } from "../../../lib/prisma";
import OrderStatusButton from "../../components/OrderStatusButton";
import Link from "next/link";

export default async function AdminOrdersPage() {
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">مدیریت سفارشات 📦</h1>
        <Link href="/admin" className="text-blue-600 text-sm hover:underline">بازگشت به محصولات</Link>
      </div>

      {orders.length === 0 ? (
        <div className="text-center p-10 bg-white rounded-xl border border-gray-100">هیچ سفارشی ثبت نشده است.</div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-4 md:p-6 rounded-xl shadow-sm border border-gray-100">
              <div className="flex flex-wrap justify-between items-start gap-2 mb-4 border-b border-gray-50 pb-3">
                <div>
                  <h2 className="font-bold text-gray-800">{order.customerName}</h2>
                  <p className="text-sm text-gray-500 mt-1">📞 {order.phone}</p>
                </div>
                <div className="text-left">
                  <span className="text-xs text-gray-400 block mb-1">کد سفارش: {order.id}</span>
                  <OrderStatusButton orderId={order.id} currentStatus={order.status} />
                </div>
              </div>
              
              <p className="text-sm text-gray-600 mb-4 bg-gray-50 p-2 rounded">📍 {order.address}</p>
              
              <div className="mb-4">
                <span className="text-xs font-bold text-gray-500 block mb-2">اقلام سفارش:</span>
                <ul className="text-sm text-gray-700 space-y-1 pr-4 list-disc marker:text-blue-500">
                  {/* پارس کردن JSON اقلام */}
                  {(order.items as any[])?.map((item: any, idx: number) => (
                    <li key={idx}>{item.name} - {item.quantity} عدد</li>
                  ))}
                </ul>
              </div>
              
              <div className="flex justify-between items-center border-t border-gray-50 pt-3">
                <span className="text-xs text-gray-400">
                  {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                </span>
                <span className="font-extrabold text-green-600">
                  {order.total.toLocaleString("fa-IR")} تومان
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
