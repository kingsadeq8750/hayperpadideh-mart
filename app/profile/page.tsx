import { auth } from "../../auth";
import { prisma } from "../../lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import LogoutButton from "../components/LogoutButton";
import { Package, User as UserIcon, MapPin, ShoppingBag, Settings } from "lucide-react";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 pb-24" dir="rtl">
      
      {/* هدر پروفایل */}
      <div className="bg-gradient-to-l from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-xl shadow-blue-200 mb-8 flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10">
          <div className="bg-white/20 backdrop-blur-md p-4 rounded-2xl">
            <UserIcon size={32} />
          </div>
          <div>
            <h1 className="text-xl font-black">{session.user.name || "کاربر هایپر"}</h1>
            <p className="text-blue-100 text-sm">{session.user.email}</p>
            {session.user.role === "ADMIN" && (
              <span className="bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block">مدیر سایت</span>
            )}
          </div>
        </div>
        <div className="relative z-10 flex gap-2">
          {session.user.role === "ADMIN" && (
            <Link href="/admin" className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2">
              <Settings size={16} /> پنل مدیریت
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>

      {/* تاریخچه سفارشات */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
          <Package className="text-blue-600" size={24} />
          تاریخچه سفارشات
        </h2>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl shadow-sm border border-slate-100">
          <ShoppingBag size={64} className="mx-auto text-slate-200 mb-4" />
          <p className="text-slate-500 mb-6">شما هنوز هیچ سفارشی ثبت نکرده‌اید!</p>
          <Link href="/" className="bg-blue-600 text-white px-8 py-3 rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all inline-block">
            شروع خرید
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-100">
                <span className="text-xs text-slate-400 font-bold">
                  {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  order.status.includes("پرداخت شده") ? "bg-green-100 text-green-700" : 
                  order.status.includes("ارسال") ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                }`}>
                  {order.status}
                </span>
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <span className="text-xs text-slate-400 block mb-1">کد سفارش: {order.id}</span>
                  <span className="font-black text-lg text-slate-800">{order.total.toLocaleString("fa-IR")} <span className="text-xs font-medium text-slate-500">تومان</span></span>
                </div>
                <MapPin size={20} className="text-slate-300" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
EOcat > app/profile/page.tsx << 'EOF'
import { auth } from "../../auth";
import { prisma } from "../../lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import LogoutButton from "../components/LogoutButton";
import { Package, User as UserIcon, MapPin, ShoppingBag, Settings } from "lucide-react";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 pb-24" dir="rtl">
      
      {/* هدر پروفایل */}
      <div className="bg-gradient-to-l from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-xl shadow-blue-200 mb-8 flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10">
          <div className="bg-white/20 backdrop-blur-md p-4 rounded-2xl">
            <UserIcon size={32} />
          </div>
          <div>
            <h1 className="text-xl font-black">{session.user.name || "کاربر هایپر"}</h1>
            <p className="text-blue-100 text-sm">{session.user.email}</p>
            {session.user.role === "ADMIN" && (
              <span className="bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block">مدیر سایت</span>
            )}
          </div>
        </div>
        <div className="relative z-10 flex gap-2">
          {session.user.role === "ADMIN" && (
            <Link href="/admin" className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2">
              <Settings size={16} /> پنل مدیریت
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>

      {/* تاریخچه سفارشات */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
          <Package className="text-blue-600" size={24} />
          تاریخچه سفارشات
        </h2>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl shadow-sm border border-slate-100">
          <ShoppingBag size={64} className="mx-auto text-slate-200 mb-4" />
          <p className="text-slate-500 mb-6">شما هنوز هیچ سفارشی ثبت نکرده‌اید!</p>
          <Link href="/" className="bg-blue-600 text-white px-8 py-3 rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all inline-block">
            شروع خرید
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-100">
                <span className="text-xs text-slate-400 font-bold">
                  {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  order.status.includes("پرداخت شده") ? "bg-green-100 text-green-700" : 
                  order.status.includes("ارسال") ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                }`}>
                  {order.status}
                </span>
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <span className="text-xs text-slate-400 block mb-1">کد سفارش: {order.id}</span>
                  <span className="font-black text-lg text-slate-800">{order.total.toLocaleString("fa-IR")} <span className="text-xs font-medium text-slate-500">تومان</span></span>
                </div>
                <MapPin size={20} className="text-slate-300" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
EOcat > app/profile/page.tsx << 'EOF'
import { auth } from "../../auth";
import { prisma } from "../../lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import LogoutButton from "../components/LogoutButton";
import { Package, User as UserIcon, MapPin, ShoppingBag, Settings } from "lucide-react";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 pb-24" dir="rtl">
      
      {/* هدر پروفایل */}
      <div className="bg-gradient-to-l from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-xl shadow-blue-200 mb-8 flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10">
          <div className="bg-white/20 backdrop-blur-md p-4 rounded-2xl">
            <UserIcon size={32} />
          </div>
          <div>
            <h1 className="text-xl font-black">{session.user.name || "کاربر هایپر"}</h1>
            <p className="text-blue-100 text-sm">{session.user.email}</p>
            {session.user.role === "ADMIN" && (
              <span className="bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block">مدیر سایت</span>
            )}
          </div>
        </div>
        <div className="relative z-10 flex gap-2">
          {session.user.role === "ADMIN" && (
            <Link href="/admin" className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2">
              <Settings size={16} /> پنل مدیریت
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>

      {/* تاریخچه سفارشات */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
          <Package className="text-blue-600" size={24} />
          تاریخچه سفارشات
        </h2>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl shadow-sm border border-slate-100">
          <ShoppingBag size={64} className="mx-auto text-slate-200 mb-4" />
          <p className="text-slate-500 mb-6">شما هنوز هیچ سفارشی ثبت نکرده‌اید!</p>
          <Link href="/" className="bg-blue-600 text-white px-8 py-3 rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all inline-block">
            شروع خرید
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-100">
                <span className="text-xs text-slate-400 font-bold">
                  {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  order.status.includes("پرداخت شده") ? "bg-green-100 text-green-700" : 
                  order.status.includes("ارسال") ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                }`}>
                  {order.status}
                </span>
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <span className="text-xs text-slate-400 block mb-1">کد سفارش: {order.id}</span>
                  <span className="font-black text-lg text-slate-800">{order.total.toLocaleString("fa-IR")} <span className="text-xs font-medium text-slate-500">تومان</span></span>
                </div>
                <MapPin size={20} className="text-slate-300" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
EOcat > app/profile/page.tsx << 'EOF'
import { auth } from "../../auth";
import { prisma } from "../../lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import LogoutButton from "../components/LogoutButton";
import { Package, User as UserIcon, MapPin, ShoppingBag, Settings } from "lucide-react";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-8 pb-24" dir="rtl">
      
      {/* هدر پروفایل */}
      <div className="bg-gradient-to-l from-blue-600 to-indigo-700 rounded-3xl p-6 text-white shadow-xl shadow-blue-200 mb-8 flex flex-col md:flex-row justify-between items-center gap-4 relative overflow-hidden">
        <div className="flex items-center gap-4 relative z-10">
          <div className="bg-white/20 backdrop-blur-md p-4 rounded-2xl">
            <UserIcon size={32} />
          </div>
          <div>
            <h1 className="text-xl font-black">{session.user.name || "کاربر هایپر"}</h1>
            <p className="text-blue-100 text-sm">{session.user.email}</p>
            {session.user.role === "ADMIN" && (
              <span className="bg-yellow-400 text-yellow-900 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 inline-block">مدیر سایت</span>
            )}
          </div>
        </div>
        <div className="relative z-10 flex gap-2">
          {session.user.role === "ADMIN" && (
            <Link href="/admin" className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors flex items-center gap-2">
              <Settings size={16} /> پنل مدیریت
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>

      {/* تاریخچه سفارشات */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-black text-slate-800 flex items-center gap-2">
          <Package className="text-blue-600" size={24} />
          تاریخچه سفارشات
        </h2>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl shadow-sm border border-slate-100">
          <ShoppingBag size={64} className="mx-auto text-slate-200 mb-4" />
          <p className="text-slate-500 mb-6">شما هنوز هیچ سفارشی ثبت نکرده‌اید!</p>
          <Link href="/" className="bg-blue-600 text-white px-8 py-3 rounded-xl text-sm font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all inline-block">
            شروع خرید
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-100">
                <span className="text-xs text-slate-400 font-bold">
                  {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                </span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  order.status.includes("پرداخت شده") ? "bg-green-100 text-green-700" : 
                  order.status.includes("ارسال") ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                }`}>
                  {order.status}
                </span>
              </div>
              <div className="flex justify-between items-end">
                <div>
                  <span className="text-xs text-slate-400 block mb-1">کد سفارش: {order.id}</span>
                  <span className="font-black text-lg text-slate-800">{order.total.toLocaleString("fa-IR")} <span className="text-xs font-medium text-slate-500">تومان</span></span>
                </div>
                <MapPin size={20} className="text-slate-300" />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
