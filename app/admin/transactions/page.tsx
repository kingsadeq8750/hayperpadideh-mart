import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight, CreditCard, CheckCircle2, XCircle, Clock } from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function AdminTransactionsPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/admin/orders");

  const transactions = await prisma.transaction.findMany({
    include: { order: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800">تراکنش‌های مالی</h1>
          <p className="text-sm text-slate-500">لیست تمام پرداخت‌های موفق و ناموفق</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {transactions.length === 0 ? (
          <div className="p-10 text-center text-slate-500">هیچ تراکنشی ثبت نشده است.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 hover:bg-slate-50 transition-colors gap-4">
                
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-full ${
                    tx.status === "SUCCESS" ? "bg-green-50 text-green-600" : 
                    tx.status === "FAILED" ? "bg-red-50 text-red-600" : 
                    "bg-yellow-50 text-yellow-600"
                  }`}>
                    {tx.status === "SUCCESS" ? <CheckCircle2 size={24} /> : 
                     tx.status === "FAILED" ? <XCircle size={24} /> : 
                     <Clock size={24} />}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                      سفارش #{tx.orderId}
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        tx.status === "SUCCESS" ? "bg-green-100 text-green-700" : 
                        tx.status === "FAILED" ? "bg-red-100 text-red-700" : 
                        "bg-yellow-100 text-yellow-700"
                      }`}>
                        {tx.status === "SUCCESS" ? "موفق" : tx.status === "FAILED" ? "ناموفق" : "در انتظار"}
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">مشتری: {tx.order.user?.name || tx.order.customerName}</p>
                    {tx.refId && <p className="text-[10px] text-slate-400 mt-1 dir-ltr text-left">RefID: {tx.refId}</p>}
                  </div>
                </div>

                <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                  <div className="text-left">
                    <span className="block text-[10px] text-slate-400 mb-1">مبلغ</span>
                    <span className="font-black text-slate-700">{tx.amount.toLocaleString("fa-IR")} <span className="text-[10px] font-normal">ت</span></span>
                  </div>
                  <div className="text-left">
                    <span className="block text-[10px] text-slate-400 mb-1">تاریخ</span>
                    <span className="font-bold text-xs text-slate-600">{new Date(tx.createdAt).toLocaleDateString("fa-IR")}</span>
                  </div>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}