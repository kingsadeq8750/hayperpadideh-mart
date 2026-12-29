
"use client";

import { useState, useEffect, useRef } from "react";
import type { FormEvent } from "react";
import { useCart } from "../context/CartContext";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import {
  User,
  Phone,
  MapPin,
  CreditCard,
  Banknote,
  ShieldCheck,
  CheckCircle2,
  TicketPercent,
  MessageSquare,
  Star,
} from "lucide-react";

const MapPicker = dynamic(
  () => import("../components/MapPicker"),
  { ssr: false }
);

type PaymentMethod = "CASH" | "ONLINE";

type PendingPayment = {
  orderId: number;
  paymentToken: string;
};

export default function CheckoutPage() {
  const { cart, total, clearCart } = useCart();
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();

  const formRef = useRef<HTMLFormElement>(null);

  const [loading, setLoading] = useState(false);
  const [pendingPayment, setPendingPayment] =
    useState<PendingPayment | null>(null);
  const [paymentError, setPaymentError] = useState("");

  const [formData, setFormData] = useState({
    customerName: "",
    phone: "",
    address: "",
    customerNotes: "",
  });

  const [location, setLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState(false);
  const [couponLoading, setCouponLoading] = useState(false);

  const [userPoints, setUserPoints] = useState(0);
  const [usePoints, setUsePoints] = useState(false);

  useEffect(() => {
    if (sessionStatus !== "authenticated") {
      setUserPoints(0);
      return;
    }

    let cancelled = false;

    async function loadPoints() {
      try {
        const response = await fetch("/api/users/points", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        if (
          !cancelled &&
          Number.isSafeInteger(data.points) &&
          data.points >= 0
        ) {
          setUserPoints(data.points);
        }
      } catch {
        if (!cancelled) setUserPoints(0);
      }
    }

    loadPoints();

    return () => {
      cancelled = true;
    };
  }, [sessionStatus]);

  const handleApplyCoupon = async () => {
    const code = couponCode.trim().toUpperCase();

    if (!code) {
      setCouponError("کد تخفیف را وارد کنید.");
      return;
    }

    setCouponLoading(true);
    setCouponError("");
    setCouponSuccess(false);

    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "اعتبارسنجی کد تخفیف ناموفق بود."
        );
      }

      setAppliedCoupon(code);
      setDiscountPercent(data.discountPercent);
      setCouponSuccess(true);
    } catch (error: unknown) {
      setAppliedCoupon("");
      setDiscountPercent(0);
      setCouponSuccess(false);

      setCouponError(
        error instanceof Error
          ? error.message
          : "خطا در بررسی کد تخفیف."
      );
    } finally {
      setCouponLoading(false);
    }
  };

  const estimatedDiscount = Math.floor(
    (total * discountPercent) / 100
  );

  const amountAfterDiscount = Math.max(
    0,
    total - estimatedDiscount
  );

  const maxPointsCanUse = Math.floor(
    amountAfterDiscount / 1000
  );

  const pointsUsed = usePoints
    ? Math.min(userPoints, maxPointsCanUse)
    : 0;

  const pointsDiscount = pointsUsed * 1000;

  const estimatedTotal = Math.max(
    0,
    amountAfterDiscount - pointsDiscount
  );

  // تلاش برای پرداخت یک سفارش موجود؛ بدون ساخت سفارش جدید
  const retryPayment = async (payment: PendingPayment) => {
    const response = await fetch("/api/payment/request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId: payment.orderId,
        paymentToken: payment.paymentToken,
      }),
    });

    const data = await response.json();

    if (!response.ok || typeof data.url !== "string") {
      throw new Error(
        data.error || "ایجاد لینک پرداخت ناموفق بود."
      );
    }

    // سفارش تا دریافت لینک معتبر از سبد حذف نمی‌شود.
    clearCart();
    setPendingPayment(null);
    window.location.href = data.url;
  };

  const handleSubmit = async (
    event: FormEvent,
    paymentMethod: PaymentMethod
  ) => {
    event.preventDefault();

    if (loading) return;

    setPaymentError("");

    // اگر سفارش آنلاین قبلاً ایجاد شده، فقط همان را ادامه بده.
    if (pendingPayment) {
      if (paymentMethod !== "ONLINE") {
        alert(
          "ابتدا وضعیت سفارش آنلاین قبلی را تعیین تکلیف کنید."
        );
        return;
      }

      setLoading(true);

      try {
        await retryPayment(pendingPayment);
      } catch (error: unknown) {
        const message =
          error instanceof Error
            ? error.message
            : "خطا در تلاش مجدد پرداخت.";

        setPaymentError(message);
        alert(
          message +
            "\n\nسفارش قبلی همچنان نگهداری شده است. سفارش جدید ثبت نکنید."
        );
      } finally {
        setLoading(false);
      }

      return;
    }

    // اعتبارسنجی واقعی فیلدهای required
    if (!formRef.current?.reportValidity()) {
      return;
    }

    if (cart.length === 0) {
      alert("سبد خرید خالی است.");
      return;
    }

    if (!location) {
      alert("لطفاً موقعیت خود را روی نقشه مشخص کنید.");
      return;
    }

    if (paymentMethod === "ONLINE" && estimatedTotal <= 0) {
      alert("مبلغ سفارش برای پرداخت آنلاین معتبر نیست.");
      return;
    }

    setLoading(true);

    try {
      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          items: cart.map((item) => ({
            id: item.id,
            quantity: item.quantity,
          })),
          lat: location.lat,
          lng: location.lng,
          paymentMethod,
          couponCode: appliedCoupon || null,
          pointsUsed,
        }),
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        throw new Error(
          orderData.error || "ثبت سفارش ناموفق بود."
        );
      }

      if (
        !Number.isSafeInteger(orderData.id) ||
        !Number.isSafeInteger(orderData.total) ||
        orderData.total < 0
      ) {
        throw new Error(
          "اطلاعات سفارش دریافتی از سرور معتبر نیست."
        );
      }

      if (paymentMethod === "ONLINE") {
        if (
          typeof orderData.paymentToken !== "string" ||
          !/^[a-f0-9]{64}$/i.test(orderData.paymentToken)
        ) {
          throw new Error(
            "توکن امن پرداخت از سرور دریافت نشد. وضعیت سفارش را بررسی کنید."
          );
        }

        // پیش از تماس با درگاه، اطلاعات ادامه پرداخت را نگه دار.
        const payment: PendingPayment = {
          orderId: orderData.id,
          paymentToken: orderData.paymentToken,
        };

        setPendingPayment(payment);

        try {
          await retryPayment(payment);
        } catch (error: unknown) {
          const message =
            error instanceof Error
              ? error.message
              : "خطا در ایجاد لینک پرداخت.";

          setPaymentError(message);

          alert(
            `سفارش شماره ${orderData.id} ثبت شده است، اما لینک پرداخت آماده نشد.\n\n` +
              `${message}\n\n` +
              "دوباره روی دکمه پرداخت آنلاین بزنید تا همین سفارش ادامه پیدا کند. سفارش جدید ثبت نکنید."
          );
        }

        return;
      }

      alert("سفارش شما با موفقیت ثبت شد.");
      clearCart();
      router.push("/");
    } catch (error: unknown) {
      alert(
        error instanceof Error
          ? error.message
          : "خطا در ثبت سفارش."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="max-w-2xl mx-auto p-4 md:p-8 pb-24"
      dir="rtl"
    >
      <h1 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2">
        <ShieldCheck className="text-blue-600" />
        تکمیل سفارش
      </h1>

      {pendingPayment && (
        <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="font-bold text-amber-800">
            سفارش شماره {pendingPayment.orderId} ثبت شده است.
          </p>
          <p className="mt-2 text-sm text-amber-700">
            لینک پرداخت هنوز دریافت نشده است. برای ادامه، فقط
            دکمه پرداخت آنلاین را بزنید. سفارش دیگری ثبت نکنید.
          </p>
          {paymentError && (
            <p className="mt-2 text-sm text-red-600">
              {paymentError}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="text-lg font-bold text-slate-700 mb-4">
            اطلاعات گیرنده
          </h2>

          <form
            ref={formRef}
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
            }}
          >
            <div className="relative">
              <User
                className="absolute right-3 top-3.5 text-slate-400"
                size={20}
              />
              <input
                required
                minLength={2}
                maxLength={100}
                type="text"
                placeholder="نام و نام خانوادگی"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4"
                value={formData.customerName}
                onChange={(event) =>
                  setFormData({
                    ...formData,
                    customerName: event.target.value,
                  })
                }
              />
            </div>

            <div className="relative">
              <Phone
                className="absolute right-3 top-3.5 text-slate-400"
                size={20}
              />
              <input
                required
                minLength={7}
                maxLength={20}
                type="tel"
                placeholder="شماره تماس"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4"
                value={formData.phone}
                onChange={(event) =>
                  setFormData({
                    ...formData,
                    phone: event.target.value,
                  })
                }
              />
            </div>

            <div className="relative">
              <MapPin
                className="absolute right-3 top-4 text-slate-400"
                size={20}
              />
              <textarea
                required
                minLength={5}
                maxLength={1000}
                rows={2}
                placeholder="آدرس دقیق پستی..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 resize-none"
                value={formData.address}
                onChange={(event) =>
                  setFormData({
                    ...formData,
                    address: event.target.value,
                  })
                }
              />
            </div>

            <div className="relative">
              <MessageSquare
                className="absolute right-3 top-4 text-slate-400"
                size={20}
              />
              <textarea
                maxLength={1000}
                rows={2}
                placeholder="توضیحات برای فروشنده (اختیاری)..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pr-10 pl-4 resize-none"
                value={formData.customerNotes}
                onChange={(event) =>
                  setFormData({
                    ...formData,
                    customerNotes: event.target.value,
                  })
                }
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                انتخاب موقعیت روی نقشه{" "}
                <span className="text-red-500">*</span>
              </label>

              <MapPicker
                onSelect={(lat, lng) =>
                  setLocation({ lat, lng })
                }
              />

              {location && (
                <p className="text-xs text-green-600 mt-2 flex items-center gap-1 font-bold">
                  <CheckCircle2 size={14} />
                  موقعیت ثبت شد.
                </p>
              )}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <div className="mb-4 pb-4 border-b border-slate-100">
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
              <TicketPercent
                size={18}
                className="text-blue-500"
              />
              کد تخفیف دارید؟
            </label>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="مثلاً: WELCOME10"
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2 text-sm text-left"
                dir="ltr"
                value={couponCode}
                disabled={!!pendingPayment || loading}
                onChange={(event) => {
                  setCouponCode(event.target.value.toUpperCase());
                  setAppliedCoupon("");
                  setDiscountPercent(0);
                  setCouponSuccess(false);
                  setCouponError("");
                }}
              />

              <button
                type="button"
                disabled={
                  couponLoading ||
                  loading ||
                  !!pendingPayment
                }
                onClick={handleApplyCoupon}
                className="bg-slate-800 text-white px-4 rounded-xl text-sm font-bold disabled:opacity-50"
              >
                {couponLoading ? "..." : "اعمال"}
              </button>
            </div>

            {couponError && (
              <p className="text-xs text-red-500 mt-2">
                {couponError}
              </p>
            )}

            {couponSuccess && (
              <p className="text-xs text-green-600 mt-2 font-bold">
                کد تخفیف {discountPercent}٪ اعمال شد.
              </p>
            )}
          </div>

          {session?.user && userPoints > 0 && (
            <div className="mb-4 pb-4 border-b border-slate-100 bg-yellow-50/50 p-3 rounded-xl border border-yellow-100">
              <label className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <Star
                    size={18}
                    className="text-yellow-500 fill-yellow-500"
                  />
                  <span className="text-sm font-bold text-slate-800">
                    استفاده از امتیازهای وفاداری
                  </span>
                </div>

                <input
                  type="checkbox"
                  checked={usePoints}
                  disabled={!!pendingPayment || loading}
                  onChange={(event) =>
                    setUsePoints(event.target.checked)
                  }
                  className="w-5 h-5 accent-yellow-500 rounded"
                />
              </label>

              <p className="text-xs text-slate-500 mt-2">
                شما {userPoints} امتیاز دارید.
                (معادل{" "}
                {(userPoints * 1000).toLocaleString("fa-IR")}{" "}
                تومان)

                {usePoints && (
                  <span className="block text-green-600 font-bold mt-1">
                    با این خرید {pointsUsed} امتیاز مصرف می‌شود.
                  </span>
                )}
              </p>
            </div>
          )}

          <div className="flex justify-between items-center mb-2">
            <span className="text-slate-500 text-sm">
              مبلغ سبد خرید:
            </span>
            <span className="font-bold text-slate-700">
              {total.toLocaleString("fa-IR")} تومان
            </span>
          </div>

          {estimatedDiscount > 0 && (
            <div className="flex justify-between items-center mb-2 text-red-500 text-sm">
              <span>تخفیف کد:</span>
              <span>
                - {estimatedDiscount.toLocaleString("fa-IR")} تومان
              </span>
            </div>
          )}

          {pointsDiscount > 0 && (
            <div className="flex justify-between items-center mb-2 text-yellow-600 text-sm">
              <span>تخفیف امتیاز:</span>
              <span>
                - {pointsDiscount.toLocaleString("fa-IR")} تومان
              </span>
            </div>
          )}

          <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
            <span className="text-slate-800 font-bold">
              مبلغ تخمینی قابل پرداخت:
            </span>

            <span className="text-2xl font-black text-green-600">
              {estimatedTotal.toLocaleString("fa-IR")}{" "}
              <span className="text-sm">تومان</span>
            </span>
          </div>

          <p className="text-xs text-slate-500 mb-4">
            مبلغ نهایی هنگام ثبت سفارش در سرور محاسبه می‌شود.
          </p>

          <div className="space-y-3">
            <button
              disabled={loading || cart.length === 0}
              onClick={(event) =>
                handleSubmit(event, "ONLINE")
              }
              type="button"
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg shadow-blue-200 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <CreditCard size={20} />
              {loading
                ? "در حال پردازش..."
                : pendingPayment
                  ? `تلاش مجدد پرداخت سفارش ${pendingPayment.orderId}`
                  : "پرداخت آنلاین"}
            </button>

            <button
              disabled={
                loading ||
                cart.length === 0 ||
                !!pendingPayment
              }
              onClick={(event) =>
                handleSubmit(event, "CASH")
              }
              type="button"
              className="w-full bg-slate-100 text-slate-700 py-4 rounded-xl font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Banknote size={20} />
              پرداخت در محل
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
