import { auth } from "../../auth";
import { redirect } from "next/navigation";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // اگر کاربر لاگین نبود یا نقش ادمین نداشت، پرتاب به صفحه اصلی
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/");
  }

  return <>{children}</>;
}
