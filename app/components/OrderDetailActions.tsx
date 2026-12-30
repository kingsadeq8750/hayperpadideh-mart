
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bike,
  CheckCircle,
  XCircle,
  Plus,
  Minus,
  Clock,
  PackageCheck,
  Banknote,
} from "lucide-react";
import toast from "react-hot-toast";

export default function OrderDetailActions({
  orderId,
  currentStatus,
  paymentMethod,
  paymentStatus,
  address,
}: {
  orderId: number;
  currentStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  address: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [prepTime, setPrepTime] = useState(30);

  const updateStatus = async (newStatus: string, time?: string) => {
    setLoading(true);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          ...(time ? { preparationTime: time } : {}),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "تغییر وضعیت ناموفق بود.");
        return;
      }

      toast.success(
        newStatus === "تحویل داده شده"
          ? "تحویل سفارش ثبت شد."
          : newStatus === "لغو شده"
            ? "سفارش لغو شد."
            : "سفارش تایید شد."
      );

      setShowTimeModal(false);
      router.refresh();
    } catch {
      toast.error("خطای شبکه یا سرور");
    } finally {
      setLoading(false);
    }
  };

  const markCashAsPaid = async () => {
    if (!confirm("آیا مبلغ سفارش واقعاً از مشتری دریافت شده است؟")) {
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus: "PAID" }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "ثبت دریافت وجه ناموفق بود.");
        return;
      }

      toast.success("دریافت وجه نقدی ثبت شد.");
      router.refresh();
    } catch {
      toast.error("خطای شبکه یا سرور");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = () => {
    updateStatus("در حال آماده‌سازی", `${prepTime} دقیقه`);
  };

  const handleRequestCourier = async () => {
    setLoading(true);

    try {
      const res = await fetch("/api/delivery", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "درخواست پیک ناموفق بود.");
        return;
      }

      toast.success("درخواست پیک ثبت شد. کد رهگیری: " + data.trackingCode);
      router.refresh();
    } catch {
      toast.error("خطا در ارتباط با سرویس پیک");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3 mt-4">
      {paymentMethod === "CASH" &&
        paymentStatus === "UNPAID" &&
        currentStatus !== "لغو شده" && (
          <button
            onClick={markCashAsPaid}
            disabled={loading}
            className="w-full bg-emerald-600 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Banknote size={20} />
            ثبت دریافت وجه نقدی
          </button>
        )}

      {paymentStatus === "PAID" && (
        <div className="text-center bg-green-50 text-green-700 rounded-xl p-3 text-sm font-bold">
          پرداخت این سفارش ثبت شده است.
        </div>
      )}

      {currentStatus === "جدید" && (
        <div className="flex gap-3">
          <button
            onClick={() => setShowTimeModal(true)}
            disabled={loading}
            className="flex-1 bg-green-600 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <CheckCircle size={20} />
            تایید سفارش
          </button>

          <button
            onClick={() => {
              if (confirm("آیا از لغو سفارش مطمئن هستید؟")) {
                updateStatus("لغو شده");
              }
            }}
            disabled={loading}
            className="flex-1 bg-red-50 text-red-600 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 border border-red-100 disabled:opacity-50"
          >
            <XCircle size={20} />
            لغو
          </button>
        </div>
      )}

      {currentStatus === "در حال آماده‌سازی" && (
        <button
          onClick={handleRequestCourier}
          disabled={loading}
          className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Bike size={22} />
          درخواست پیک با الوپیک
        </button>
      )}

      {currentStatus === "ارسال شده" && (
        <button
          onClick={() => {
            if (confirm("آیا سفارش واقعاً به مشتری تحویل داده شده است؟")) {
              updateStatus("تحویل داده شده");
            }
          }}
          disabled={loading}
          className="w-full bg-emerald-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <PackageCheck size={22} />
          ثبت تحویل سفارش
        </button>
      )}

      {showTimeModal && (
        <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl">
            <div className="text-center mb-6">
              <div className="bg-blue-50 text-blue-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3">
                <Clock size={32} />
              </div>

              <h3 className="font-black text-xl text-slate-800">
                زمان آماده‌سازی
              </h3>
            </div>

            <div className="flex items-center justify-between bg-slate-50 p-2 rounded-2xl mb-6 border border-slate-200">
              <button
                onClick={() => setPrepTime((prev) => prev + 5)}
                disabled={loading}
                className="w-12 h-12 bg-white text-blue-600 rounded-xl flex items-center justify-center shadow-sm"
              >
                <Plus size={24} />
              </button>

              <div className="text-2xl font-black text-slate-800">
                {prepTime} دقیقه
              </div>

              <button
                onClick={() => setPrepTime((prev) => Math.max(5, prev - 5))}
                disabled={loading}
                className="w-12 h-12 bg-white text-red-500 rounded-xl flex items-center justify-center shadow-sm"
              >
                <Minus size={24} />
              </button>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleConfirm}
                disabled={loading}
                className="flex-1 bg-green-600 text-white py-3 rounded-xl font-bold disabled:opacity-50"
              >
                تایید نهایی
              </button>

              <button
                onClick={() => setShowTimeModal(false)}
                disabled={loading}
                className="px-6 bg-slate-100 text-slate-600 rounded-xl font-bold"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
