import { auth } from "../../auth";
import { prisma } from "../../lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import LogoutButton from "../components/LogoutButton";
import OrderStatusStepper from "../components/OrderStatusStepper";
import { Package, User as UserIcon, MapPin, ShoppingBag, Settings, Truck, Heart, ChevronLeft, Apple, Beef, ShoppingBasket, Star, Bell, MessageSquare, MessageSquarePlus } from "lucide-react";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const params = await searchParams;
  const activeTab = params.tab || "orders";

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      orders: { orderBy: { createdAt: "desc" } },
      wishlists: { include: { product: true }, orderBy: { id: "desc" } },
      notifications: { where: { isRead: false } }
    }
  });

  if (!user) redirect("/login");

  const totalSpent = user.orders
    .filter(o => o.status.includes("پرداخت شده") || o.status.includes("تحویل"))
    .reduce((sum, order) => sum + order.total, 0);
  const orderCount = user.orders.length;

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 pb-24" dir="rtl">
      
      {/* هدر پروفایل */}
      <div className="bg-gradient-to-l from-blue-600 to-indigo-700 rounded-3xl p-6 md:p-8 text-white shadow-xl shadow-blue-200 mb-6 relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
        
        <div className="flex items-center gap-4 relative z-10 w-full md:w-auto">
          <div className="bg-white/20 backdrop-blur-md p-4 rounded-2xl">
            <UserIcon size={40} />
          </div>
          <div>
            <h1 className="text-2xl font-black">{user.name || "کاربر هایپر"}</h1>
            <p className="text-blue-100 text-sm mt-1">{user.email}</p>
            {user.role === "ADMIN" && (
              <span className="bg-yellow-400 text-yellow-900 text-[10px] font-bold px-3 py-1 rounded-full mt-2 inline-block">مدیر سایت</span>
            )}
          </div>
        </div>

        <div className="flex gap-2 relative z-10 w-full md:w-auto justify-between md:justify-end">
          <div className="bg-white/10 backdrop-blur-md px-3 py-3 rounded-xl text-center flex-1 md:flex-none">
            <span className="block text-[10px] md:text-xs text-blue-100 mb-1">مجموع خرید</span>
            <span className="font-bold text-sm md:text-lg">{totalSpent.toLocaleString("fa-IR")} <span className="text-[10px] font-normal">ت</span></span>
          </div>
          <div className="bg-white/10 backdrop-blur-md px-3 py-3 rounded-xl text-center flex-1 md:flex-none">
            <span className="block text-[10px] md:text-xs text-blue-100 mb-1">سفارشات</span>
            <span className="font-bold text-sm md:text-lg">{orderCount}</span>
          </div>
          <div className="bg-yellow-400 text-yellow-900 backdrop-blur-md px-3 py-3 rounded-xl text-center flex-1 md:flex-none shadow-lg shadow-yellow-200/50">
            <span className="block text-[10px] md:text-xs font-bold mb-1 flex items-center justify-center gap-1"><Star size={12} className="fill-yellow-900" /> امتیاز</span>
            <span className="font-black text-sm md:text-lg">{user.points}</span>
          </div>
        </div>
      </div>

      {/* تب‌ها و دکمه‌ها */}
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex w-full bg-slate-100 p-1.5 rounded-2xl">
          <Link href="/profile?tab=orders" className={`flex-1 text-center py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'orders' ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}>
            سفارشات من
          </Link>
          <Link href="/profile?tab=wishlist" className={`flex-1 text-center py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === 'wishlist' ? 'bg-white shadow-sm text-red-500' : 'text-slate-500 hover:text-slate-700'}`}>
            علاقه‌مندی‌ها
          </Link>
        </div>
        
        <div className="flex flex-wrap gap-2">
          {user.role === "ADMIN" && (
            <Link href="/admin" className="flex-1 min-w-[120px] bg-slate-800 text-white px-2 py-3 rounded-xl text-sm font-bold hover:bg-slate-900 transition-colors flex items-center justify-center gap-2 shadow-sm whitespace-nowrap">
              <Settings size={18} /> مدیریت
            </Link>
          )}
          
          <Link href="/profile/notifications" className="flex-1 min-w-[120px] relative bg-white border border-slate-200 text-slate-700 px-2 py-3 rounded-xl text-sm font-bold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 shadow-sm whitespace-nowrap">
            <Bell size={18} /> اعلان‌ها
            {user.notifications.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                {user.notifications.length}
              </span>
            )}
          </Link>

          <Link href="/profile/tickets" className="flex-1 min-w-[120px] bg-white border border-slate-200 text-slate-700 px-2 py-3 rounded-xl text-sm font-bold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 shadow-sm whitespace-nowrap">
            <MessageSquare size={18} /> پشتیبانی
          </Link>

          <div className="flex-1 min-w-[120px]">
            <LogoutButton />
          </div>
        </div>
      </div>

      {/* بخش سفارشات */}
      {activeTab === "orders" && (
        <div className="space-y-6">
          {user.orders.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-3xl shadow-sm border border-slate-100">
              <ShoppingBag size={64} className="mx-auto text-slate-200 mb-4" />
              <p className="text-slate-500 mb-6">شما هنوز هیچ سفارشی ثبت نکرده‌اید!</p>
              <Link href="/" className="bg-blue-600 text-white px-8 py-3 rounded-xl text-sm font-bold hover:bg-blue-700 inline-block">شروع خرید</Link>
            </div>
          ) : (
            user.orders.map((order) => (
              <div key={order.id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                
                <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-100">
                  <span className="text-xs text-slate-400 font-bold">{new Date(order.createdAt).toLocaleDateString("fa-IR")} - کد: {order.id}</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    order.status.includes("پرداخت شده") || order.status.includes("تحویل") ? "bg-green-100 text-green-700" : 
                    order.status.includes("ارسال") ? "bg-blue-100 text-blue-700" : 
                    order.status === "لغو شده" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"
                  }`}>{order.status}</span>
                </div>

                <OrderStatusStepper status={order.status} prepTime={order.preparationTime} />

                <div className="flex justify-between items-end mt-6 pt-4 border-t border-slate-50">
                  <div>
                    <span className="text-xs text-slate-400 block mb-1">مبلغ کل:</span>
                    <span className="font-black text-lg text-slate-800">{order.total.toLocaleString("fa-IR")} <span className="text-xs font-medium text-slate-500">تومان</span></span>
                  </div>
                  {order.trackingCode && (
                    <div className="text-left bg-blue-50 p-2 rounded-lg border border-blue-100">
                      <span className="text-[10px] text-blue-600 block mb-1 flex items-center gap-1"><Truck size={12}/> کد رهگیری:</span>
                      <span className="font-bold text-sm text-blue-800 tracking-wider dir-ltr block">{order.trackingCode}</span>
                    </div>
                  )}
                </div>

                {order.status === "تحویل داده شده" && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    {order.feedbackRating ? (
                      <div className="bg-yellow-50 p-3 rounded-xl border border-yellow-100 flex items-center justify-between">
                        <span className="text-sm font-bold text-yellow-800">شما به این سفارش امتیاز داده‌اید:</span>
                        <div className="flex gap-1" dir="ltr">
                          {[1,2,3,4,5].map(s => <Star key={s} size={14} className={s <= order.feedbackRating! ? "fill-yellow-500 text-yellow-500" : "text-gray-300"} />)}
                        </div>
                      </div>
                    ) : (
                      <Link href={`/profile/feedback/${order.id}`} className="w-full bg-slate-800 text-white py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-900 transition-colors">
                        <MessageSquarePlus size={18} /> ثبت بازخورد از این خرید
                      </Link>
                    )}
                  </div>
                )}

              </div>
            ))
          )}
        </div>
      )}

      {/* بخش علاقه‌مندی‌ها */}
      {activeTab === "wishlist" && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {user.wishlists.length === 0 ? (
            <div className="col-span-full bg-white p-12 text-center rounded-3xl shadow-sm border border-slate-100">
              <Heart size={64} className="mx-auto text-slate-200 mb-4" />
              <p className="text-slate-500 mb-6">لیست علاقه‌مندی‌های شما خالی است!</p>
              <Link href="/" className="bg-red-500 text-white px-8 py-3 rounded-xl text-sm font-bold hover:bg-red-600 inline-block">دیدن محصولات</Link>
            </div>
          ) : (
            user.wishlists.map((wish) => (
              <Link href={`/products/${wish.product.id}`} key={wish.id} className="bg-white rounded-2xl border border-slate-100 p-3 flex flex-col group hover:shadow-lg transition-all">
                <div className="h-32 bg-slate-50 rounded-xl flex items-center justify-center relative mb-3 overflow-hidden">
                  {wish.product.image ? (
                    <img src={wish.product.image} alt={wish.product.name} className="w-full h-full object-cover" />
                  ) : wish.product.category === "میوه" ? (
                    <Apple size={40} className="text-green-500" />
                  ) : wish.product.category === "گوشت" ? (
                    <Beef size={40} className="text-red-500" />
                  ) : (
                    <ShoppingBasket size={40} className="text-blue-500" />
                  )}
                </div>
                <h3 className="text-sm font-bold text-slate-800 mb-2 line-clamp-1">{wish.product.name}</h3>
                <div className="mt-auto flex items-center justify-between">
                  <span className="text-sm font-black text-slate-800">{wish.product.price.toLocaleString("fa-IR")} <span className="text-[10px] font-normal text-slate-500">ت</span></span>
                  <div className="bg-slate-50 p-1.5 rounded-lg text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                    <ChevronLeft size={16} />
                  </div>
                </div>
              </Link>
            ))
          )}
        </div>
      )}

    </div>
  );
}
