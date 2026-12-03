"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (res.ok) {
      alert("ثبت‌نام موفق! حالا وارد شوید.");
      router.push("/login");
    } else {
      alert("خطا در ثبت‌نام. ایمیل تکراری است.");
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 bg-white rounded-xl shadow-sm border border-gray-100" dir="rtl">
      <h1 className="text-2xl font-bold text-center mb-6">ثبت‌نام در هایپر پدیده</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input required type="text" placeholder="نام کامل" className="w-full border p-2.5 rounded-lg" onChange={e => setFormData({...formData, name: e.target.value})} />
        <input required type="email" placeholder="ایمیل" className="w-full border p-2.5 rounded-lg" onChange={e => setFormData({...formData, email: e.target.value})} />
        <input required type="password" placeholder="رمز عبور" className="w-full border p-2.5 rounded-lg" onChange={e => setFormData({...formData, password: e.target.value})} />
        <button type="submit" className="w-full bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-700">ثبت‌نام</button>
      </form>
      <p className="text-center mt-4 text-sm text-gray-500">حساب دارید؟ <Link href="/login" className="text-blue-600">وارد شوید</Link></p>
    </div>
  );
}
