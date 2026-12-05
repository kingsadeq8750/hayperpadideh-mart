"use client";

import { useState } from "react";
import { useCart } from "../context/CartContext";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import { User, Phone, MapPin, CreditCard, Banknote, ShieldCheck, CheckCircle2 } from "lucide-react";

// لود داینامیک نقشه (بدون SSR)
const MapPicker = dynamic(() => import("../components/MapPicker"), { ssr: false });

export default function CheckoutPage() {
  const { cart, total, clearCart } = useCart();
  const { data: session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ customerName: "", phone: "", address: "" });
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  const handleSubmit = async (e: React.FormEvent, paymentMethod: "cash" | "online") => {
    e.preventDefault();
    if (cart.length === 0) return alert("سبد خرید خالی است!");
    if (!location) return alert("لطفاً موقعیت خود را روی نقشه مشخص کنید تا پیک بتواند به شما مراجعه کند.");
    
    setLoading(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          ...formData, 
          total, 
          items: cart, 
          userId: session?.user?.id,
          lat: location.lat,
          lng: location.lng
        }),
      });

      const orderData = await res.json();
      if (!res.ok) throw new Error("خطا در ثبت سفارش");

      if (paymentMethod === "online") {
        const payRes = await fetch("/api/payment/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amount: total, orderId: orderData.id, description: `سفارش ${orderData.id}` }),
        });
        const payData = await payRes.json();
        if (payData.url) { clearCart(); window.location.href = payData.url; }
        else { alert("خطا در اتصال به درگاه"); }
      } else {
        alert("✅ سفارش شما ثبت شد.");
        clearCart();
        router.push("/");
      }
    } catch (error) {
      alert("❌ خطای شبکه یا سرور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 pb-24" dir="rtl">
      <h1 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2">
        <ShieldCheck className="text-blue-600" />
        تکمیل سفارش
      </h1>
      
      <div className="grid grid-cols-1 gap-6">
        
        {/* باکس اطلاعات ارسال */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-bold text-slate-700 mb-4">اطلاعات گیرنده</h2>
          <form className="space-y-4">
            <div className="relative">
              <User className="absolute right-3 top-3.5 text-slate-400" size={20} />
              <input required type="text" placeholder="نام و نام خانوادگی" 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
                value={formData.customerName} onChange={(e) => setFormData({...formData, customerName: e.target.value})} />
            </div>
            <div className="relative">
              <Phone className="absolute right-3 top-3.5 text-slate-400" size={20} />
              <input required type="tel" placeholder="شماره تماس" 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
                value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
            </div>
            <div className="relative">
              <MapPin className="absolute right-3 top-4 text-slate-400" size={20} />
              <textarea required rows={2} placeholder="آدرس دقیق پستی (خیابان، کوچه، پلاک)..." 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none" 
                value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} />
            </div>
            
            {/* نقشه انتخاب موقعیت */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">انتخاب موقعیت روی نقشه <span className="text-red-500">*</span></label>
              <MapPicker onSelect={(lat, lng) => setLocation({ lat, lng })} />
              {location && (
                <p className="text-xs text-green-600 mt-2 flex items-center gap-1 font-bold">
                  <CheckCircle2 size={14} /> موقعیت شما با موفقیت ثبت شد (Lat: {location.lat.toFixed(4)}, Lng: {location.lng.toFixed(4)})
                </p>
              )}
            </div>
          </form>
        </div>

        {/* باکس پرداخت */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
            <span className="text-slate-500 font-medium">مبلغ قابل پرداخت:</span>
            <span className="text-2xl font-black text-green-600">{total.toLocaleString("fa-IR")} <span className="text-sm">تومان</span></span>
          </div>

          <div className="space-y-3">
            <button disabled={loading} onClick={(e) => handleSubmit(e, "online")} type="button" 
              className="w-full bg-blue-600 text-white py-4 rounded-xl hover:bg-blue-700 transition-all font-bold shadow-lg shadow-blue-200 flex items-center justify-center gap-2 disabled:opacity-50">
              <CreditCard size={20} />
              {loading ? "در حال انتقال..." : "پرداخت آنلاین (درگاه بانکی)"}
            </button>
            <button disabled={loading} onClick={(e) => handleSubmit(e, "cash")} type="button" 
              className="w-full bg-slate-100 text-slate-700 py-4 rounded-xl hover:bg-slate-200 transition-all font-bold flex items-center justify-center gap-2 disabled:opacity-50">
              <Banknote size={20} />
              پرداخت در محل (هنگام تحویل)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
