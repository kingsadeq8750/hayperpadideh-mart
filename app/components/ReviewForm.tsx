"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { useSession } from "next-auth/react";
import Link from "next/link";

export default function ReviewForm({ productId }: { productId: number }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { data: session } = useSession();

  if (!session) {
    return <div className="bg-slate-50 p-4 rounded-xl text-center text-sm text-slate-600">برای ثبت نظر ابتدا <Link href="/login" className="text-blue-600 font-bold">وارد شوید</Link>.</div>;
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, rating, comment })
    });
    setComment("");
    setLoading(false);
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-6">
      <h4 className="font-bold text-slate-800 mb-3 text-sm">ثبت نظر شما</h4>
      <div className="flex gap-1 mb-3" dir="ltr">
        {[1, 2, 3, 4, 5].map(star => (
          <button type="button" key={star} onClick={() => setRating(star)}>
            <Star size={24} className={star <= rating ? "fill-yellow-400 text-yellow-400" : "text-slate-300"} />
          </button>
        ))}
      </div>
      <textarea required value={comment} onChange={e => setComment(e.target.value)} rows={3} placeholder="نظر خود را بنویسید..." className="w-full bg-white border border-slate-200 rounded-lg p-2 text-sm mb-3 resize-none" />
      <button disabled={loading} type="submit" className="bg-slate-800 text-white px-6 py-2 rounded-lg text-sm font-bold disabled:opacity-50">
        {loading ? "در حال ارسال..." : "ارسال نظر"}
      </button>
    </form>
  );
}
