
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Truck, Bike, Loader2 } from "lucide-react";

export default function OrderActions({
  orderId,
  currentStatus,
  currentTrackingCode,
  address,
}: {
  orderId: number;
  currentStatus: string;
  currentTrackingCode: string | null;
  address: string;
}) {
  const [loading, setLoading] = useState(false);
  const [requestingCourier, setRequestingCourier] = useState(false);
  const [status, setStatus] = useState(currentStatus);
  const [trackingCode, setTrackingCode] = useState(currentTrackingCode || "");
  const router = useRouter();

  const statuses = [
    "در حال بررسی",
    "در حال آماده‌سازی",
    "ارسال شده",
    "تحویل داده شده",
    "لغو شده",
  ];

  const isTehran = address.includes("تهران");

  const handleUpdate = async () => {
    setLoading(true);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, trackingCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "خطا در بروزرسانی سفارش");
      }

      alert("تغییرات سفارش ذخیره شد.");
      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "خطای ارتباط با سرور"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRequestCourier = async () => {
    setRequestingCourier(true);

    try {
      const res = await fetch("/api/delivery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "خطا در ثبت درخواست پیک");
      }

      alert(`پیک ثبت شد. کد رهگیری: ${data.trackingCode}`);
      setTrackingCode(data.trackingCode);
      setStatus("ارسال شده");
      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "خطای ارتباط با الوپیک"
      );
    } finally {
      setRequestingCourier(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 mt-4 pt-4 border-t border-slate-100">
      {isTehran && !trackingCode && (
        <button
          onClick={handleRequestCourier}
          disabled={requestingCourier}
          className="bg-indigo-600 text-white py-2.5 rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2 disabled:bg-slate-400 shadow-md shadow-indigo-200"
        >
          {requestingCourier ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Bike size={18} />
          )}
          {requestingCourier
            ? "در حال ثبت در الوپیک..."
            : "درخواست پیک الوپیک (ویژه تهران)"}
        </button>
      )}

      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1">
          <label className="text-xs text-slate-500 mb-1 block">
            تغییر وضعیت
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-slate-50"
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label className="text-xs text-slate-500 mb-1 flex items-center gap-1">
            <Truck size={14} />
            کد رهگیری پستی / پیک
          </label>
          <input
            type="text"
            value={trackingCode}
            onChange={(e) => setTrackingCode(e.target.value)}
            placeholder="مثلاً: 123456789"
            className="w-full border border-slate-200 rounded-lg p-2 text-sm bg-slate-50 text-left dir-ltr"
          />
        </div>
      </div>

      <button
        onClick={handleUpdate}
        disabled={loading}
        className="bg-slate-800 text-white py-2 rounded-lg text-sm font-bold hover:bg-slate-900 transition-colors flex items-center justify-center gap-2 disabled:bg-slate-400"
      >
        <Save size={16} />
        {loading ? "در حال ذخیره..." : "ذخیره تغییرات دستی"}
      </button>
    </div>
  );
}
