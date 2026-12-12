"use client";

import { useState } from "react";
import { Send, Users, Crown, AlertTriangle, Sparkles, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminMarketingManager() {
  const [segment, setSegment] = useState("all");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const segments = [
    { id: "all", label: "همه مشتریان", icon: Users, color: "text-blue-500", bg: "bg-blue-50" },
    { id: "vip", label: "مشتریان VIP", icon: Crown, color: "text-yellow-500", bg: "bg-yellow-50" },
    { id: "at-risk", label: "در خطر از دست رفتن", icon: AlertTriangle, color: "text-red-500", bg: "bg-red-50" },
    { id: "new", label: "مشتریان جدید", icon: Sparkles, color: "text-green-500", bg: "bg-green-50" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return toast.error("لطفاً متن پیامک را وارد کنید");

    if (!confirm("آیا از ارسال این پیامک به دسته‌بندی انتخاب شده مطمئن هستید؟")) return;

    setLoading(true);
    try {
      const res = await fetch("/api/marketing/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ segment, message }),
      });
      const data = await res.json();

      if (res.ok) {
        toast.success(`پیامک با موفقیت به ${data.count} نفر ارسال شد`);
        setMessage("");
      } else {
        toast.error(data.error);
      }
    } catch {
      toast.error("خطا در ارسال پیامک");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100">
      <div className="mb-8">
        <h2 className="text-xl font-black text-slate-800 mb-2">انتخاب مخاطبین</h2>
        <p className="text-sm text-slate-500 mb-6">مشتریان هدف خود را برای ارسال پیامک انتخاب کنید.</p>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {segments.map((seg) => {
            const Icon = seg.icon;
            const isActive = segment === seg.id;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => setSegment(seg.id)}
                className={`p-4 rounded-2xl border-2 transition-all flex flex-col items-center gap-3 ${
                  isActive ? "border-blue-600 bg-blue-50/50 shadow-md" : "border-slate-100 bg-white hover:border-slate-200"
                }`}
              >
                <div className={`p-3 rounded-full ${seg.bg} ${seg.color}`}>
                  <Icon size={24} />
                </div>
                <span className={`text-xs font-bold ${isActive ? "text-blue-700" : "text-slate-600"}`}>{seg.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mb-6">
          <label className="flex items-center gap-2 text-lg font-black text-slate-800 mb-3">
            <MessageSquare className="text-blue-500" /> متن پیامک
          </label>
          <textarea
            required
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="متن پیامک خود را اینجا بنویسید... (مثلاً: کد تخفیف ویژه ۲۰٪ برای شما)"
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none"
          />
          <div className="flex justify-between items-center mt-2 px-1">
            <span className="text-xs text-slate-400">پیامک به صورت خودکار به شماره تماس ثبت شده در آخرین سفارش ارسال می‌شود.</span>
            <span className="text-xs font-bold text-slate-500">{message.length} کاراکتر</span>
          </div>
        </div>

        <button
          disabled={loading || !message}
          type="submit"
          className="w-full bg-blue-600 text-white py-4 rounded-2xl font-black text-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-200 disabled:bg-slate-300 disabled:shadow-none"
        >
          {loading ? "در حال ارسال..." : (
            <>
              <Send size={22} /> ارسال کمپین پیامکی
            </>
          )}
        </button>
      </form>
    </div>
  );
}