"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Truck } from "lucide-react";

export default function OrderActions({ orderId, currentStatus, currentTrackingCode }: { orderId: number, currentStatus: string, currentTrackingCode: string | null }) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(currentStatus);
  const [trackingCode, setTrackingCode] = useState(currentTrackingCode || "");
  const router = useRouter();

  const statuses = ["در حال بررسی", "در حال آماده‌سازی", "ارسال شده", "تحویل داده شده", "لغو شده"];

  const handleUpdate = async () => {
    setLoading(true);
    await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: orderId, status, trackingCode }),
    });
    router.refresh();
    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-3 mt-4 pt-4 border-t border-slate-100">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1">
          <label className="text-xs text-slate-500 mb-1 block">تغییر وضعیت</label>
          <select 
            value={status} 
            onChange={(e) => setStatus(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-slate-50 focus:ring-blue-500"
          >
            {statuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        
        <div className="flex-1">
          <label className="text-xs text-slate-500 mb-1 flex items-center gap-1">
            <Truck size={14} /> کد رهگیری پستی
          </label>
          <input 
            type="text" 
            value={trackingCode} 
            onChange={(e) => setTrackingCode(e.target.value)}
            placeholder="مثلاً: 123456789"
            className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-slate-50 focus:ring-blue-500 text-left dir-ltr"
          />
        </div>
      </div>
      
      <button 
        onClick={handleUpdate}
        disabled={loading}
        className="bg-blue-600 text-white py-2 rounded-lg text-sm font-bold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:bg-slate-400"
      >
        <Save size={16} />
        {loading ? "در حال ذخیره..." : "ذخیره تغییرات سفارش"}
      </button>
    </div>
  );
}
