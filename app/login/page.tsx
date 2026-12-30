
"use client";

import { useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, LogIn } from "lucide-react";
import toast from "react-hot-toast";

export default function LoginPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) return;

    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
        redirect: false,
      });

      if (!res || res.error || !res.ok) {
        toast.error("ایمیل یا رمز عبور اشتباه است");
        setLoading(false);
        return;
      }

      const session = await getSession();

      if (!session?.user) {
        toast.error("ورود انجام شد اما دریافت اطلاعات حساب ناموفق بود.");
        setLoading(false);
        return;
      }

      if (
        session.user.role === "ADMIN" ||
        session.user.role === "STAFF"
      ) {
        toast.success("خوش آمدید");
        router.push("/admin");
      } else {
        toast.success("خوش آمدید");
        router.push("/");
      }

      router.refresh();
    } catch {
      toast.error("ارتباط با سرور برقرار نشد. دوباره تلاش کنید.");
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center bg-slate-50 p-4"
      dir="rtl"
    >
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 border border-slate-100">
        <div className="text-center mb-8">
          <div className="bg-blue-50 text-blue-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <LogIn size={32} />
          </div>

          <h1 className="text-2xl font-black text-slate-800">
            ورود به حساب
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            به هایپر پدیده خوش آمدید
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <Mail
              className="absolute right-3 top-3.5 text-slate-400"
              size={20}
            />

            <input
              required
              type="email"
              autoComplete="email"
              value={formData.email}
              disabled={loading}
              placeholder="ایمیل"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  email: e.target.value,
                })
              }
            />
          </div>

          <div className="relative">
            <Lock
              className="absolute right-3 top-3.5 text-slate-400"
              size={20}
            />

            <input
              required
              type="password"
              autoComplete="current-password"
              value={formData.password}
              disabled={loading}
              placeholder="رمز عبور"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60"
              onChange={(e) =>
                setFormData({
                  ...formData,
                  password: e.target.value,
                })
              }
            />
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-blue-600 text-white font-bold py-3.5 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all disabled:opacity-70"
          >
            {loading ? "در حال ورود..." : "ورود به سایت"}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-slate-500">
          حساب کاربری ندارید؟{" "}
          <Link
            href="/register"
            className="text-blue-600 font-bold hover:underline"
          >
            ثبت‌نام کنید
          </Link>
        </p>
      </div>
    </div>
  );
}
