"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bike, CheckCircle, XCircle, Plus, Minus, Clock } from "lucide-react";
import toast from "react-hot-toast";

export default function OrderDetailActions({ orderId, currentStatus, address }: { orderId: number, currentStatus: string, address: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [prepTime, setPrepTime] = useState(30); 
  
  const isTehran = address.includes("تهران");
  const showCourierBtn = isTehran && currentStatus !== "جدید" && currentStatus !== "لغو شده" && currentStatus !== "تحویل داده شده";

  const updateStatus = async (newStatus: string, time?: string) => {
    setLoading(true);
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, preparationTime: time }),
      });
      
      toast.success(newStatus === "لغو شده" ? "سفارش لغو شد." : "سفارش تایید شد و منتقل شد.");
      
      // این خط باعث می‌شود صفحه کاملاً رفرش شود و سفارش حتماً از تب جدید حذف و به بررسی شده برود
      window.location.href = "/admin/orders?tab=reviewed";
      
    } catch (error) {
      toast.error("خطا در تغییر وضعیت");
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    updateStatus("در حال آماده‌سازی", `${prepTime} دقیقه`);
    setShowTimeModal(false);
  };

  const handleRequestCourier = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/delivery", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (res.ok) { toast.success("پیک الوپیک ثبت شد"); updateStatus("ارسال شده"); } 
      else { toast.error(data.error); }
    } catch { toast.error("خطای شبکه"); } 
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-3 mt-4">
      {currentStatus === "جدید" && (
        <div className="flex gap-3">
          <button onClick={() => setShowTimeModal(true)} disabled={loading} className="flex-1 bg-green-600 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-700 shadow-lg shadow-green-200">
            <CheckCircle size={20} /> تایید سفارش
          </button>
          <button onClick={() => { if(confirm("آیا از لغو سفارش مطمئن هستید؟")) updateStatus("لغو شده"); }} disabled={loading} className="flex-1 bg-red-50 text-red-600 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-100 border border-red-100">
            <XCircle size={20} /> لغو
          </button>
        </div>
      )}

      {showCourierBtn && (
        <button onClick={handleRequestCourier} disabled={loading} className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-200 mt-4">
          <Bike size={22} /> درخواست پیک با الوپیک
        </button>
      )}

      {showTimeModal && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-center mb-6">
              <div className="bg-blue-50 text-blue-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                <Clock size={32} />
              </div>
              <h3 className="font-black text-xl text-slate-800">زمان آماده‌سازی</h3>
              <p className="text-sm text-slate-500 mt-2">این زمان به مشتری نمایش داده می‌شود.</p>
            </div>

            <div className="flex items-center justify-between bg-slate-50 p-2 rounded-2xl mb-6 border border-slate-200">
              <button onClick={() => setPrepTime(prev => prev + 5)} className="w-12 h-12 bg-white text-blue-600 rounded-xl flex items-center justify-center shadow-sm hover:bg-blue-50">
                <Plus size={24} />
              </button>
              <div className="text-2xl font-black text-slate-800 flex items-baseline gap-1">
                {prepTime} <span className="text-sm font-normal text-slate-500">دقیقه</span>
              </div>
              <button onClick={() => setPrepTime(prev => Math.max(5, prev - 5))} className="w-12 h-12 bg-white text-red-500 rounded-xl flex items-center justify-center shadow-sm hover:bg-red-50">
                <Minus size={24} />
              </button>
            </div>

            <div className="flex gap-3">
              <button onClick={handleConfirm} disabled={loading} className="flex-1 bg-green-600 text-white py-3 rounded-xl font-bold hover:bg-green-700 shadow-md">
                تایید نهایی
              </button>
              <button onClick={() => setShowTimeModal(false)} className="px-6 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200">
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}