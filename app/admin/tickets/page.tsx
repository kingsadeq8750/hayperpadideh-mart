import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight, MessageSquare, Clock } from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function AdminTicketsPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/admin/orders");

  const tickets = await prisma.ticket.findMany({
    include: { user: true, replies: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800">تیکت‌های پشتیبانی</h1>
          <p className="text-sm text-slate-500">پیام‌های مشتریان</p>
        </div>
      </div>

      <div className="space-y-3">
        {tickets.length === 0 ? (
          <div className="p-10 text-center bg-white rounded-2xl border border-slate-100 text-slate-500">هیچ تیکتی وجود ندارد.</div>
        ) : (
          tickets.map((t) => (
            <Link href={`/admin/tickets/${t.id}`} key={t.id} className="block bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:bg-slate-50 transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <MessageSquare size={18} className="text-blue-500" />
                  <h3 className="font-bold text-slate-800">{t.subject}</h3>
                </div>
                <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${t.status === "باز" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>{t.status}</span>
              </div>
              <div className="flex justify-between items-center text-xs text-slate-500 mt-3">
                <span>کاربر: {t.user.name || t.user.email}</span>
                <span className="flex items-center gap-1"><Clock size={12}/> {new Date(t.createdAt).toLocaleDateString("fa-IR")}</span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}