"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await signIn("credentials", {
      email: formData.email,
      password: formData.password,
      redirect: false,
    });

    if (res?.error) {
      alert("ایمیل یا رمز عبور اشتباه است");
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 bg-white rounded-xl shadow-sm border border-gray-100" dir="rtl">
      <h1 className="text-2xl font-bold text-center mb-6">ورود به حساب</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input required type="email" placeholder="ایمیل" className="w-full border p-2.5 rounded-lg" onChange={e => setFormData({...formData, email: e.target.value})} />
        <input required type="password" placeholder="رمز عبور" className="w-full border p-2.5 rounded-lg" onChange={e => setFormData({...formData, password: e.target.value})} />
        <button disabled={loading} type="submit" className="w-full bg-green-600 text-white py-2.5 rounded-lg hover:bg-green-700 disabled:bg-gray-400">ورود</button>
      </form>
      <p className="text-center mt-4 text-sm text-gray-500">حساب ندارید؟ <Link href="/register" className="text-blue-600">ثبت‌نام کنید</Link></p>
    </div>
  );
}
