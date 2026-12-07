import { auth } from "../../auth";
import { redirect } from "next/navigation";
import AdminBottomNav from "../components/AdminBottomNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // اجازه ورود به ادمین و کارمند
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
