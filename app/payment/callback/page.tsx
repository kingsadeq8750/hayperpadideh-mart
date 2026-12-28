"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

type PaymentStatus = "loading" | "success" | "failed" | "pending";

type VerifyResponse = {
  success?: boolean;
  pending?: boolean;
  error?: string;
  message?: string;
};

function CallbackContent() {
  const searchParams = useSearchParams();

  const [paymentStatus, setPaymentStatus] =
    useState<PaymentStatus>("loading");

  useEffect(() => {
    let isMounted = true;

    const verifyPayment = async () => {
      const authority = searchParams.get("Authority");
      const orderId = searchParams.get("orderId");
      const callbackStatus = searchParams.get("Status");

      if (
        !authority ||
        !orderId ||
        !["OK", "NOK"].includes(String(callbackStatus))
      ) {
        if (isMounted) {
          setPaymentStatus("failed");
        }
        return;
      }

      try {
        const response = await fetch("/api/payment/verify", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            authority,
            orderId,
            status: callbackStatus,
          }),
          cache: "no-store",
        });

        const result =
          (await response.json()) as VerifyResponse;

        if (!isMounted) return;

        if (result.success) {
          setPaymentStatus("success");
        } else if (result.pending) {
          setPaymentStatus("pending");
        } else {
          setPaymentStatus("failed");
        }
      } catch (error) {
        console.error("PAYMENT CALLBACK ERROR:", error);

        if (isMounted) {
          setPaymentStatus("failed");
        }
      }
    };

    void verifyPayment();

    return () => {
      isMounted = false;
    };
  }, [searchParams]);

  return (
    <div
      className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center"
      dir="rtl"
    >
      {paymentStatus === "loading" && (
        <div className="p-8">
          <h1 className="text-xl font-bold animate-pulse text-blue-600">
            در حال بررسی و تأیید پرداخت...
          </h1>
          <p className="text-gray-500 text-sm mt-3">
            لطفاً صفحه را نبندید.
          </p>
        </div>
      )}

      {paymentStatus === "success" && (
        <div className="bg-green-50 p-8 rounded-2xl shadow-sm border border-green-100 max-w-md w-full">
          <div className="text-5xl mb-4">✅</div>

          <h1 className="text-2xl font-bold text-green-700 mb-2">
            پرداخت با موفقیت تأیید شد
          </h1>

          <p className="text-gray-600 mb-6 text-sm">
            پرداخت شما ثبت شده و سفارش در حال آماده‌سازی است.
          </p>

          <Link
            href="/"
            className="inline-block bg-green-600 text-white px-6 py-3 rounded-lg"
          >
            بازگشت به فروشگاه
          </Link>
        </div>
      )}

      {paymentStatus === "pending" && (
        <div className="bg-yellow-50 p-8 rounded-2xl shadow-sm border border-yellow-200 max-w-md w-full">
          <div className="text-5xl mb-4">⏳</div>

          <h1 className="text-2xl font-bold text-yellow-700 mb-2">
            پرداخت هنوز تأیید نشده است
          </h1>

          <p className="text-gray-700 mb-6 text-sm">
            نتیجه پرداخت از سمت درگاه قطعی نشده است.
            وضعیت سفارش را در بخش سفارش‌های حساب کاربری بررسی کنید.
          </p>

          <Link
            href="/profile"
            className="inline-block bg-yellow-600 text-white px-6 py-3 rounded-lg"
          >
            مشاهده حساب کاربری
          </Link>
        </div>
      )}

      {paymentStatus === "failed" && (
        <div className="bg-red-50 p-8 rounded-2xl shadow-sm border border-red-100 max-w-md w-full">
          <div className="text-5xl mb-4">❌</div>

          <h1 className="text-2xl font-bold text-red-700 mb-2">
            تأیید پرداخت انجام نشد
          </h1>

          <p className="text-gray-600 mb-6 text-sm">
            نتیجه پرداخت قابل تأیید نیست.
            برای بررسی وضعیت سفارش، به حساب کاربری مراجعه کنید.
          </p>

          <Link
            href="/profile"
            className="inline-block bg-red-600 text-white px-6 py-3 rounded-lg"
          >
            مشاهده سفارش‌ها
          </Link>
        </div>
      )}
    </div>
  );
}

export default function CallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="text-center p-10" dir="rtl">
          در حال بارگذاری...
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}