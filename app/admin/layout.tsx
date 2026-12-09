import { auth } from "../../auth";
import { redirect } from "next/navigation";
import AdminBottomNav from "../components/AdminBottomNav";
import type { Metadata, Viewport } from "next";

// این بخش به مرورگر می‌گوید این یک اپلیکیشن جداست
export const metadata: Metadata = {
  title: "هایپر پارتـنر | پنل مدیریت",
  manifest: "/admin-manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#1e293b", // رنگ تیره برای پنل مدیریت
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role)) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16 md:pb-0" dir="rtl">
      {children}
      <AdminBottomNav />
    </div>
  );
}