"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OrderStatusButton({ orderId, currentStatus }: { orderId: number, currentStatus: string }) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const statuses = ["در حال بررسی", "در حال آماده‌سازی", "ارسال شده", "تحویل داده شده"];

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLoading(true);
    await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: orderId, status: e.target.value }),
    });
    router.refresh();
    setLoading(false);
  };

  return (
    <select 
      disabled={loading}
      value={currentStatus} 
      onChange={handleChange}
      className="border border-gray-300 rounded-lg p-1.5 text-xs md:text-sm bg-gray-50 focus:ring-blue-500"
    >
      {statuses.map(s => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}
