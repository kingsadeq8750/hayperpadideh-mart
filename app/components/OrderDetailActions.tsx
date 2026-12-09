"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bike, CheckCircle, XCircle } from "lucide-react";
import toast from "react-hot-toast";

export default function OrderDetailActions({ orderId, currentStatus, address }: { orderId: number, currentStatus: string, address: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  // چک کردن اینکه آیا آدرس تهرانه یا نه
  const isTehran = address.includes("تهران");
  
  // شرط نمایش دکمه پیک: تهران باشد و سفارش جدید یا لغو شده یا تحویل داده شده نباشد
  const showCourierBtn = isTehran && currentStatus !== "جدید" && currentStatus !== "لغو شده" && currentStatus !== "تحویل داده شده";

  const updateStatus = async (newStatus: string, prepTime?: string) => {
    setLoading(true);
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus, preparationTime: prepTime }),
    });
    toast.success("وضعیت سفارش بروزرسانی شد");
    router.refresh();
    setLoading(false);
  };

  const handleConfirm = () => {
    const time = prompt("زمان آماده‌سازی را وارد کنید (مثلاً: 30 دقیقه):", "30 دقیقه");
    if (time !== null) updateStatus("در حال آماده‌سازی", time);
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
      {showCourierBtn && (
        <button onClick={handleRequestCourier} disabled={loading} className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-200">
          <Bike size={20} /> درخواست پیک با الوپیک
        </button>
      )}

      {currentStatus === "جدید" && (
        <div className="flex gap-3">
          <button onClick={handleConfirm} disabled={loading} className="flex-1 bg-green-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-700">
            <CheckCircle size={18} /> تایید سفارش
          </button>
          <button onClick={() => { if(confirm("آیا از لغو سفارش مطمئن هستید؟")) updateStatus("لغو شده"); }} disabled={loading} className="flex-1 bg-red-50 text-red-600 py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-red-100 border border-red-100">
            <XCircle size={18} /> لغو سفارش
          </button>
        </div>
      )}
    </div>
  );
}