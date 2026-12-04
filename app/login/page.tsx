"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, LogIn } from "lucide-react";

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
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir="rtl">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-8 border border-slate-100">
        
        <div className="text-center mb-8">
          <div className="bg-blue-50 text-blue-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <LogIn size={32} />
          </div>
          <h1 className="text-2xl font-black text-slate-800">ورود به حساب</h1>
          <p className="text-sm text-slate-500 mt-2">به هایپر پدیده خوش آمدید</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <Mail className="absolute right-3 top-3.5 text-slate-400" size={20} />
            <input required type="email" placeholder="ایمیل خود را وارد کنید" 
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
              onChange={e => setFormData({...formData, email: e.target.value})} />
          </div>
          
          <div className="relative">
            <Lock className="absolute right-3 top-3.5 text-slate-400" size={20} />
            <input required type="password" placeholder="رمز عبور" 
              className="w-full bg-slate-50 border border-slate-200 text-slate-700 rounded-xl py-3 pr-10 pl-4 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
              onChange={e => setFormData({...formData, password: e.target.value})} />
          </div>

          <button disabled={loading} type="submit" 
            className="w-full bg-blue-600 text-white font-bold py-3.5 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all disabled:opacity-70 flex justify-center items-center gap-2">
            {loading ? "در حال ورود..." : "ورود به سایت"}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-slate-500">
          حساب کاربری ندارید؟ <Link href="/register" className="text-blue-600 font-bold hover:underline">ثبت‌نام کنید</Link>
        </p>
      </div>
    </div>
  );
}
