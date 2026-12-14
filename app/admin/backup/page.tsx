import Link from "next/link";
import { ArrowRight, Database, Download, ShieldAlert } from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function AdminBackupPage() {
  const session = await auth();

  if (session?.user?.role !== "ADMIN") {
    redirect("/admin/orders");
  }

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin"
          className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors"
        >
          <ArrowRight size={20} />
        </Link>

        <div>
          <h1 className="text-2xl font-black text-slate-800">
            پشتیبان‌گیری از داده‌ها
          </h1>
          <p className="text-sm text-slate-500">
            دانلود نسخه پشتیبان دیتابیس
          </p>
        </div>
      </div>

      <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 text-center">
        <div className="bg-blue-50 text-blue-600 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
          <Database size={40} />
        </div>

        <h2 className="text-xl font-bold text-slate-800 mb-3">
          دانلود نسخه پشتیبان (JSON)
        </h2>

        <p className="text-sm text-slate-500 leading-relaxed mb-8 max-w-md mx-auto">
          با کلیک روی دکمه زیر، اطلاعات فروشگاه در قالب یک فایل JSON دانلود
          می‌شود. این فایل را در جای امنی نگهداری کنید.
        </p>

        <a
          href="/api/admin/backup"
          download
          className="inline-flex items-center justify-center gap-2 bg-slate-800 text-white px-8 py-4 rounded-xl font-bold hover:bg-slate-900 transition-all shadow-lg shadow-slate-200 w-full md:w-auto"
        >
          <Download size={20} />
          دانلود فایل پشتیبان
        </a>

        <div className="mt-8 bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3 text-right">
          <ShieldAlert
            className="text-amber-500 mt-0.5 shrink-0"
            size={20}
          />
          <p className="text-xs text-amber-800 leading-relaxed">
            <strong>توجه امنیتی:</strong> فایل بک‌آپ ممکن است حاوی اطلاعات
            محرمانه کاربران باشد. آن را در شبکه‌های اجتماعی یا فضای عمومی
            آپلود نکنید.
          </p>
        </div>
      </div>
    </div>
  );
}