import { auth } from "../../auth";
import { prisma } from "../../lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import LogoutButton from "../components/LogoutButton";
import { Package, User as UserIcon } from "lucide-react";

export default async function ProfilePage() {
  const session = await auth();
  
  // اگر کاربر لاگین نکرده باشد، به صفحه ورود می‌رود
  if (!session?.user) {
    redirect("/login");
  }

  // دریافت سفارشات این کاربر خاص
  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      
      {/* کارت اطلاعات کاربر */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <div className="bg-blue-100 p-3 rounded-full text-blue-600">
            <UserIcon size={32} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-800">{session.user.name || "کاربر هایپر"}</h1>
            <p className="text-sm text-gray-500">{session.user.email}</p>
          </div>
        </div>
        <LogoutButton />
      </div>

      {/* لیست سفارشات */}
      <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Package size={20} className="text-blue-500" />
        تاریخچه سفارشات
      </h2>

      {orders.length === 0 ? (
        <div className="bg-white p-10 text-center rounded-xl shadow-sm border border-gray-100">
          <p className="text-gray-500 mb-4">شما هنوز هیچ سفارشی ثبت نکرده‌اید!</p>
          <Link href="/" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors">
            شروع خرید
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center">
              <div>
                <span className="text-xs text-gray-400 block mb-1">
                  کد سفارش: {order.id} | {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                </span>
                <span className="font-bold text-gray-700">{order.total.toLocaleString("fa-IR")} تومان</span>
              </div>
              <div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  order.status.includes("پرداخت شده") ? "bg-green-100 text-green-700" : 
                  order.status.includes("ارسال") ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                }`}>
                  {order.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
