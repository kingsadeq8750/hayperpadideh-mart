
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OrderStatusButton({
  orderId,
  currentStatus,
}: {
  orderId: number;
  currentStatus: string;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const statuses = [
    "در حال بررسی",
    "در حال آماده‌سازی",
    "ارسال شده",
    "تحویل داده شده",
  ];

  const handleChange = async (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const newStatus = e.target.value;
    setLoading(true);

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "خطا در تغییر وضعیت سفارش");
      }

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

  return (
    <select
      disabled={loading}
      value={currentStatus}
      onChange={handleChange}
      className="border border-gray-300 rounded-lg p-1.5 text-xs md:text-sm bg-gray-50 focus:ring-blue-500"
    >
      {statuses.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </select>
  );
}
