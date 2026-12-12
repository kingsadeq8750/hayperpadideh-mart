import { auth } from "../../auth";
import { redirect } from "next/navigation";
import AdminNavWrapper from "../components/AdminNavWrapper";
import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: "هایپر پارتـنر | پنل مدیریت",
  manifest: "/admin-manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#1e293b",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let session;
  
  try {
    session = await auth();
  } catch (error) {
    return (
      <div className="p-10 text-center text-red-600 font-bold" dir="rtl">
        خطا در احراز هویت! لطفاً متغیرهای محیطی (DATABASE_URL و AUTH_SECRET) را در Vercel بررسی کنید.
      </div>
    );
  }

  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role)) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16 md:pb-0" dir="rtl">
      {children}
      {/* استفاده از فایل واسط که مشکل ssr:false را حل می‌کند */}
      <AdminNavWrapper />
    </div>
  );
}
