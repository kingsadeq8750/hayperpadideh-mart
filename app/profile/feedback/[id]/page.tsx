
"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Star,
  ArrowRight,
  MessageSquare,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

export default function FeedbackPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (loading) return;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      toast.error("لطفاً امتیاز معتبر انتخاب کنید.");
      return;
    }

    if (comment.trim().length > 1000) {
      toast.error("توضیحات حداکثر ۱۰۰۰ کاراکتر باشد.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`/api/orders/${id}/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rating,
          comment: comment.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "خطا در ثبت بازخورد");
        return;
      }

      toast.success("از بازخورد ارزشمند شما سپاسگزاریم!");

      router.push("/profile");
      router.refresh();

    } catch (error) {
      toast.error("ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen bg-slate-50 p-4 md:p-8 flex items-center justify-center"
      dir="rtl"
    >
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-6 md:p-8 border border-slate-100">

        <Link
          href="/profile"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-green-700 mb-6"
        >
          <ArrowRight size={18} />
          بازگشت به پروفایل
        </Link>

        <div className="text-center mb-8">

          <div className="bg-yellow-50 text-yellow-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Star size={32} className="fill-yellow-500" />
          </div>

          <h1 className="text-xl font-black text-slate-800">
            نظر شما برای ما ارزشمند است
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            تجربه خود از خرید و تحویل سفارش شماره
            <span className="font-bold text-slate-800"> #{id} </span>
            را با ما در میان بگذارید.
          </p>

        </div>

        <form onSubmit={handleSubmit}>

          <div className="flex justify-center gap-3 mb-6" dir="ltr">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => setRating(star)}
                disabled={loading}
                aria-label={`امتیاز ${star} از ۵`}
                aria-pressed={rating === star}
                className="focus:outline-none hover:scale-110 transition-transform disabled:opacity-50"
              >
                <Star
                  size={36}
                  className={
                    star <= rating
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-slate-300"
                  }
                />
              </button>
            ))}
          </div>

          <p className="text-center text-sm font-bold text-yellow-600 mb-6">
            {rating === 5 && "عالی بود!"}
            {rating === 4 && "خیلی خوب بود!"}
            {rating === 3 && "متوسط بود."}
            {rating === 2 && "نیاز به بهبود دارد."}
            {rating === 1 && "رضایت‌بخش نبود."}
          </p>

          <div className="mb-6">

            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
              <MessageSquare size={16} className="text-blue-500" />
              توضیحات (اختیاری)
            </label>

            <textarea
              rows={4}
              value={comment}
              maxLength={1000}
              disabled={loading}
              onChange={(e) => setComment(e.target.value)}
              placeholder="مثلاً: بسته‌بندی عالی بود، میوه‌ها تازه بودند و پیک خوش‌برخورد بود..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 resize-none outline-none disabled:opacity-50"
            />

            <p className="text-left text-xs text-slate-400 mt-1">
              {comment.length} / ۱۰۰۰
            </p>

          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-green-700 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-green-800 transition-all shadow-lg shadow-green-200 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                در حال ارسال...
              </>
            ) : (
              <>
                <CheckCircle2 size={20} />
                ثبت بازخورد
              </>
            )}
          </button>

        </form>

        <p className="text-center text-xs text-slate-400 mt-6">
          از اینکه به هایپر پدیده کمک می‌کنید بهتر شویم، سپاسگزاریم.
        </p>

      </div>
    </div>
  );
}
