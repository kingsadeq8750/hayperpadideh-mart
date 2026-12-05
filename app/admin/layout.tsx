import { auth } from "../../auth";
import { redirect } from "next/navigation";
import AdminBottomNav from "../components/AdminBottomNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // اگر کاربر لاگین نبود یا نقش ادمین نداشت، پرتاب به صفحه اصلی
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16 md:pb-0" dir="rtl">
      {children}
      <AdminBottomNav />
    </div>
  );
}
