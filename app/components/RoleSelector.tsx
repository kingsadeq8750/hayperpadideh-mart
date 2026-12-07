"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export default function RoleSelector({ userId, currentRole }: { userId: string, currentRole: string }) {
  const [role, setRole] = useState(currentRole);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newRole = e.target.value;
    setRole(newRole);
    setLoading(true);

    const res = await fetch(`/api/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    });

    if (res.ok) {
      toast.success("نقش کاربر با موفقیت تغییر کرد");
      router.refresh();
    } else {
      toast.error("خطا در تغییر نقش");
      setRole(currentRole); // برگرداندن به حالت قبل در صورت خطا
    }
    setLoading(false);
  };

  return (
    <select
      value={role}
      onChange={handleChange}
      disabled={loading}
      className={`text-xs font-bold rounded-lg px-3 py-1.5 border outline-none cursor-pointer transition-colors ${
        role === "ADMIN" ? "bg-yellow-50 text-yellow-700 border-yellow-200" :
        role === "STAFF" ? "bg-blue-50 text-blue-700 border-blue-200" :
        "bg-slate-50 text-slate-600 border-slate-200"
      }`}
    >
      <option value="USER">مشتری (کاربر عادی)</option>
      <option value="STAFF">کارمند (دسترسی محدود)</option>
      <option value="ADMIN">مدیر کل (دسترسی کامل)</option>
    </select>
  );
}
