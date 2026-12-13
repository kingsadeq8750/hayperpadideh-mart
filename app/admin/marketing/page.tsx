import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";
import AdminMarketingManager from "../../components/AdminMarketingManager";

export default async function AdminMarketingPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") redirect("/admin/orders");

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800">پنل بازاریابی و پیامک</h1>
          <p className="text-sm text-slate-500">ارسال پیامک انبوه به دسته‌های مختلف مشتریان</p>
        </div>
      </div>

      <AdminMarketingManager />
    </div>
  );
}