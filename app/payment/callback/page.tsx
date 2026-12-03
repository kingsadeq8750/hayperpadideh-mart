"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

function CallbackContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "failed">("loading");

  useEffect(() => {
    const verifyPayment = async () => {
      const authority = searchParams.get("Authority");
      const orderId = searchParams.get("orderId");
      const statusParam = searchParams.get("Status");

      if (statusParam === "OK" && authority && orderId) {
        try {
          // ارسال به API برای تایید نهایی
          const res = await fetch("/api/payment/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ authority, orderId }),
          });
          
          if (res.ok) {
            setStatus("success");
            // بعد از ۳ ثانیه هدایت به صفحه اصلی
            setTimeout(() => { router.push("/"); router.refresh(); }, 3000);
          } else {
            setStatus("failed");
          }
        } catch (e) {
          setStatus("failed");
        }
      } else {
        setStatus("failed");
      }
    };

    verifyPayment();
  }, [searchParams, router]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center" dir="rtl">
      {status === "loading" && <h1 className="text-xl font-bold animate-pulse text-blue-600">در حال تایید پرداخت...</h1>}
      
      {status === "success" && (
        <div className="bg-green-50 p-8 rounded-2xl shadow-sm border border-green-100">
          <div className="text-5xl mb-4">✅</div>
          <h1 className="text-2xl font-bold text-green-700 mb-2">پرداخت با موفقیت انجام شد!</h1>
          <p className="text-gray-600 mb-6 text-sm">سفارش شما ثبت شد و در حال آماده‌سازی است.</p>
          <Link href="/" className="bg-green-600 text-white px-6 py-2 rounded-lg">بازگشت به فروشگاه</Link>
        </div>
      )}

      {status === "failed" && (
        <div className="bg-red-50 p-8 rounded-2xl shadow-sm border border-red-100">
          <div className="text-5xl mb-4">❌</div>
          <h1 className="text-2xl font-bold text-red-700 mb-2">پرداخت ناموفق بود!</h1>
          <p className="text-gray-600 mb-6 text-sm">اگر مبلغی کسر شده، تا ۷۲ ساعت آینده به حساب شما برمی‌گردد.</p>
          <Link href="/cart" className="bg-red-600 text-white px-6 py-2 rounded-lg">بازگشت به سبد خرید</Link>
        </div>
      )}
    </div>
  );
}

export default function CallbackPage() {
  return (
    <Suspense fallback={<div className="text-center p-10">Loading...</div>}>
      <CallbackContent />
    </Suspense>
  );
}
