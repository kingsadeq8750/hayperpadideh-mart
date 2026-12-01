"use client";

import { useState } from "react";
import { useCart } from "../context/CartContext";
import { useRouter } from "next/navigation";

export default function CheckoutPage() {
  const { cart, total, clearCart } = useCart();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ customerName: "", phone: "", address: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return alert("سبد خرید خالی است!");
    
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          total,
          items: cart,
        }),
      });

      if (res.ok) {
        alert("✅ سفارش شما با موفقیت ثبت شد! کارشناسان ما به زودی با شما تماس می‌گیرند.");
        clearCart();
        router.push("/");
        router.refresh();
      } else {
        alert("❌ خطا در ثبت سفارش");
      }
    } catch (error) {
      alert("❌ خطای شبکه");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-4 md:p-8 mt-4 bg-white rounded-xl shadow-sm border border-gray-100 mb-20 md:mb-8" dir="rtl">
      <h1 className="text-2xl font-bold text-gray-800 mb-6 text-center">تکمیل اطلاعات سفارش</h1>
      
      <div className="bg-blue-50 text-blue-800 p-4 rounded-lg mb-6 flex justify-between font-bold text-sm">
        <span>مبلغ قابل پرداخت:</span>
        <span>{total.toLocaleString("fa-IR")} تومان</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">نام و نام خانوادگی</label>
          <input required type="text" className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-blue-500 focus:border-blue-500" 
            value={formData.customerName} onChange={(e) => setFormData({...formData, customerName: e.target.value})} placeholder="مثلاً: علی رضایی" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">شماره تماس</label>
          <input required type="tel" className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-blue-500 focus:border-blue-500" 
            value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} placeholder="۰۹۱۲۳۴۵۶۷۸۹" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">آدرس دقیق پستی</label>
          <textarea required rows={3} className="w-full border border-gray-300 rounded-lg p-2.5 focus:ring-blue-500 focus:border-blue-500" 
            value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} placeholder="استان، شهر، خیابان..." />
        </div>

        <button disabled={loading} type="submit" className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition-colors font-bold mt-4 disabled:bg-gray-400">
          {loading ? "در حال ثبت..." : "ثبت نهایی سفارش"}
        </button>
      </form>
    </div>
  );
}
