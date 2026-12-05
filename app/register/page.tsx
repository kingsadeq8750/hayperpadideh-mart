"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, UserPlus, User } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      // خواندن پاسخ سرور (چه موفق و چه ناموفق)
      const data = await res.json();

      if (res.ok) {
        alert("ثبت‌نام موفق! حالا وارد شوید.");
        router.push("/login");
      } else {
        // نمایش خطای دقیقی که از سمت سرور می‌آید
        alert(`خطای سرور: ${data.error || "خطای ناشناخته"}`);
        setLoading(false);
      }
    } catch (error) {
      alert("خطای ارتباط با شبکه");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-8 border border-slate-100">
        
        <div className="text-center mb-8">
          <div className="bg-green-50 text-green-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <UserPlus size={32} />
          </div>
          <h1 className="text-2xl font-black text-slate-800">ایجاد حساب جدید</h1>
          <p className="text-sm text-slate-500 mt-2">به خانواده بزرگ ما بپیوندید</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <User className="absolute right-3 top-3.5 text-slate-400" size={20} />
            <input required type="text" placeholder="نام و نام خانوادگی" 
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" 
              onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          
          <div className="relative">
            <Mail className="absolute right-3 top-3.5 text-slate-400" size={20} />
            <input required type="email" placeholder="ایمیل" 
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" 
              onChange={e => setFormData({...formData, email: e.target.value})} />
          </div>
          
          <div className="relative">
            <Lock className="absolute right-3 top-3.5 text-slate-400" size={20} />
            <input required type="password" placeholder="رمز عبور" 
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all" 
              onChange={e => setFormData({...formData, password: e.target.value})} />
          </div>

          <button disabled={loading} type="submit" 
            className="w-full bg-green-600 text-white font-bold py-3.5 rounded-xl hover:bg-green-700 shadow-lg shadow-green-200 transition-all disabled:opacity-70">
            {loading ? "در حال ثبت..." : "ثبت‌نام"}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-slate-500">
          قبلاً ثبت‌نام کرده‌اید؟ <Link href="/login" className="text-green-600 font-bold hover:underline">وارد شوید</Link>
        </p>
      </div>
    </div>
  );
}
