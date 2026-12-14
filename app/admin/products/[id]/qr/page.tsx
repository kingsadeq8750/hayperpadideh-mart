
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Printer, AlertCircle, Loader2 } from "lucide-react";
import ProductQRCode from "../../../../components/ProductQRCode";

type Product = {
  id: number;
  name: string;
  price: number;
  category: string;
  image: string | null;
  isActive: boolean;
  stock: number;
};

export default function ProductQRPage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    async function loadProduct() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`/api/products/${encodeURIComponent(id)}`, {
          method: "GET",
          cache: "no-store",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "دریافت اطلاعات محصول ناموفق بود");
        }

        if (!cancelled) {
          setProduct(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "خطای ناشناخته در دریافت محصول"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  function handlePrint() {
    window.print();
  }

  if (loading) {
    return (
      <main
        dir="rtl"
        className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50"
      >
        <Loader2 className="animate-spin text-green-700" size={40} />
        <p className="text-slate-600">در حال دریافت اطلاعات محصول...</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main
        dir="rtl"
        className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50 p-5"
      >
        <AlertCircle size={45} className="text-red-500" />
        <p className="text-center text-red-600">
          {error || "محصول پیدا نشد"}
        </p>

        <Link
          href="/admin/products"
          className="rounded-xl bg-green-700 px-5 py-3 text-white"
        >
          بازگشت به محصولات
        </Link>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-slate-100 p-4">
      <div className="no-print mx-auto mb-5 flex max-w-xl items-center justify-between gap-3">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-slate-700 shadow-sm"
        >
          <ArrowRight size={18} />
          بازگشت
        </Link>

        <button
          type="button"
          onClick={handlePrint}
          className="inline-flex items-center gap-2 rounded-xl bg-green-700 px-5 py-3 font-bold text-white shadow-sm"
        >
          <Printer size={18} />
          چاپ QR
        </button>
      </div>

      <section className="qr-print-card mx-auto flex max-w-sm flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="mb-2 text-xl font-black text-slate-900">
          هایپر پدیده
        </h1>

        <p className="mb-5 text-sm text-slate-500">
          کد شناسایی محصول
        </p>

        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-2">
          <ProductQRCode productId={product.id} size={220} />
        </div>

        <h2 className="mb-2 text-lg font-bold text-slate-900">
          {product.name}
        </h2>

        <p className="text-sm text-slate-500">
          دسته‌بندی: {product.category}
        </p>

        <p className="mt-2 text-sm text-slate-600">
          کد محصول: {product.id}
        </p>

        <p className="mt-2 text-sm font-bold text-slate-700">
          {product.price.toLocaleString("fa-IR")} تومان
        </p>

        <p className="mt-2 text-xs text-slate-400">
          {product.isActive ? "محصول فعال" : "محصول غیرفعال"}
        </p>
      </section>

      <style jsx global>{`
        @media print {
          @page {
            size: 80mm 100mm;
            margin: 3mm;
          }

          body {
            background: white !important;
          }

          .no-print {
            display: none !important;
          }

          .qr-print-card {
            width: 100% !important;
            max-width: none !important;
            border: none !important;
            box-shadow: none !important;
            margin: 0 auto !important;
            break-inside: avoid;
          }
        }
      `}</style>
    </main>
  );
}
