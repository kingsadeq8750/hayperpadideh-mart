"use client";

import { useState, useEffect } from "react";
import { useCart } from "../context/CartContext";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import { User, Phone, MapPin, CreditCard, Banknote, ShieldCheck, CheckCircle2, TicketPercent, MessageSquare, Star } from "lucide-react";

const MapPicker = dynamic(() => import("../components/MapPicker"), { ssr: false });

export default function CheckoutPage() {
  const { cart, total, clearCart } = useCart();
  const session = useSession()?.data; 
  const router = useRouter();
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ customerName: "", phone: "", address: "", customerNotes: "" });
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  
  const [couponCode, setCouponCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState(false);

  // متغیرهای امتیاز
  const [userPoints, setUserPoints] = useState(0);
  const [usePoints, setUsePoints] = useState(false);

  useEffect(() => {
    if (session?.user) {
      // دریافت موجودی امتیاز کاربر
      fetch("/api/user/points").then(res => res.json()).then(data => setUserPoints(data.points || 0));
    }
  }, [session]);

  const handleApplyCoupon = async () => {
    if (!couponCode) return;
    setCouponError(""); setCouponSuccess(false);
    const res = await fetch("/api/coupons/validate", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: couponCode }),
    });
    const data = await res.json();
    if (res.ok) { setDiscountPercent(data.discountPercent); setCouponSuccess(true); } 
    else { setCouponError(data.error); setDiscountPercent(0); }
  };

  const discountAmount = Math.floor((total * discountPercent) / 100);
  const maxPointsCanUse = Math.floor((total - discountAmount) / 1000); // هر امتیاز ۱۰۰۰ تومان
  const pointsUsed = usePoints ? Math.min(userPoints, maxPointsCanUse) : 0;
  const pointsDiscount = pointsUsed * 1000;
  const finalTotal = total - discountAmount - pointsDiscount;

  const handleSubmit = async (e: React.FormEvent, paymentMethod: "cash" | "online") => {
    e.preventDefault();
    if (cart.length === 0) return alert("سبد خرید خالی است!");
    if (!location) return alert("لطفاً موقعیت خود را روی نقشه مشخص کنید.");
    
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          ...formData, total: finalTotal, discountAmount: discountAmount + pointsDiscount, 
          couponCode: discountPercent > 0 ? couponCode : null,
          items: cart, userId: session?.user?.id, lat: location.lat, lng: location.lng,
          pointsUsed: pointsUsed
        }),
      });

      const orderData = await res.json();
      if (!res.ok) throw new Error(orderData.error || "خطا در ثبت سفارش");

      if (paymentMethod === "online") {
        const payRes = await fetch("/api/payment/request", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: finalTotal, orderId: orderData.id, description: `سفارش ${orderData.id}` }),
        });
        const payData = await payRes.json();
        if (payData.url) { clearCart(); window.location.href = payData.url; }
        else { alert("خطا در اتصال به درگاه"); }
      } else {
        alert("✅ سفارش شما ثبت شد.");
        clearCart(); router.push("/");
      }
    } catch (error: any) { alert(`❌ ${error.message}`); } 
    finally { setLoading(false); }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 pb-24" dir="rtl">
      <h1 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2"><ShieldCheck className="text-blue-600" /> تکمیل سفارش</h1>
      
      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-bold text-slate-700 mb-4">اطلاعات گیرنده</h2>
          <form className="space-y-4">
            <div className="relative">
              <User className="absolute right-3 top-3.5 text-slate-400" size={20} />
              <input required type="text" placeholder="نام و نام خانوادگی" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20" value={formData.customerName} onChange={(e) => setFormData({...formData, customerName: e.target.value})} />
            </div>
            <div className="relative">
              <Phone className="absolute right-3 top-3.5 text-slate-400" size={20} />
              <input required type="tel" placeholder="شماره تماس" className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20" value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
            </div>
            <div className="relative">
              <MapPin className="absolute right-3 top-4 text-slate-400" size={20} />
              <textarea required rows={2} placeholder="آدرس دقیق پستی..." className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20 resize-none" value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} />
            </div>
            <div className="relative">
              <MessageSquare className="absolute right-3 top-4 text-slate-400" size={20} />
              <textarea rows={2} placeholder="توضیحات برای فروشنده (اختیاری)..." className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20 resize-none" value={formData.customerNotes} onChange={(e) => setFormData({...formData, customerNotes: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">انتخاب موقعیت روی نقشه <span className="text-red-500">*</span></label>
              <MapPicker onSelect={(lat, lng) => setLocation({ lat, lng })} />
              {location && <p className="text-xs text-green-600 mt-2 flex items-center gap-1 font-bold"><CheckCircle2 size={14} /> موقعیت ثبت شد.</p>}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          {/* بخش کد تخفیف */}
          <div className="mb-4 pb-4 border-b border-slate-100">
             <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2"><TicketPercent size={18} className="text-blue-500"/> کد تخفیف دارید؟</label>
             <div className="flex gap-2">
               <input type="text" placeholder="مثلا: WELCOME10" className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm text-left dir-ltr" value={couponCode} onChange={e => setCouponCode(e.target.value.toUpperCase())} />
               <button type="button" onClick={handleApplyCoupon} className="bg-slate-800 text-white px-4 rounded-xl text-sm font-bold">اعمال</button>
             </div>
             {couponError && <p className="text-xs text-red-500 mt-2">{couponError}</p>}
             {couponSuccess && <p className="text-xs text-green-600 mt-2 font-bold">کد تخفیف {discountPercent}٪ اعمال شد!</p>}
          </div>

          {/* بخش استفاده از امتیاز */}
          {session?.user && userPoints > 0 && (
            <div className="mb-4 pb-4 border-b border-slate-100 bg-yellow-50/50 p-3 rounded-xl border border-yellow-100">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <Star size={18} className="text-yellow-500 fill-yellow-500" />
                  <span className="text-sm font-bold text-slate-800">استفاده از امتیازهای وفاداری</span>
                </div>
                <input type="checkbox" checked={usePoints} onChange={e => setUsePoints(e.target.checked)} className="w-5 h-5 accent-yellow-500 rounded" />
              </label>
              <p className="text-xs text-slate-500 mt-2">
                شما {userPoints} امتیاز دارید. (معادل {(userPoints * 1000).toLocaleString("fa-IR")} تومان)
                {usePoints && <span className="block text-green-600 font-bold mt-1">با این خرید {pointsUsed} امتیاز مصرف می‌شود.</span>}
              </p>
            </div>
          )}

          <div className="flex justify-between items-center mb-2">
            <span className="text-slate-500 text-sm">مبلغ سبد خرید:</span>
            <span className="font-bold text-slate-700">{total.toLocaleString("fa-IR")} تومان</span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between items-center mb-2 text-red-500 text-sm">
              <span>تخفیف کد:</span><span>- {discountAmount.toLocaleString("fa-IR")} تومان</span>
            </div>
          )}
          {pointsDiscount > 0 && (
            <div className="flex justify-between items-center mb-2 text-yellow-600 text-sm">
              <span>تخفیف امتیاز:</span><span>- {pointsDiscount.toLocaleString("fa-IR")} تومان</span>
            </div>
          )}
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
            <span className="text-slate-800 font-bold">مبلغ قابل پرداخت:</span>
            <span className="text-2xl font-black text-green-600">{finalTotal.toLocaleString("fa-IR")} <span className="text-sm">تومان</span></span>
          </div>

          <div className="space-y-3">
            <button disabled={loading} onClick={(e) => handleSubmit(e, "online")} type="button" className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-blue-200 flex items-center justify-center gap-2 disabled:opacity-50"><CreditCard size={20} /> {loading ? "..." : "پرداخت آنلاین"}</button>
            <button disabled={loading} onClick={(e) => handleSubmit(e, "cash")} type="button" className="w-full bg-slate-100 text-slate-700 py-4 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"><Banknote size={20} /> پرداخت در محل</button>
          </div>
        </div>
      </div>
    </div>
  );
}
