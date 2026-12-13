"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, Package } from "lucide-react";
import toast from "react-hot-toast";

type Product = {
  id: number;
  name: string;
  stock: number;
};

export default function InventoryRestockForm({
  products,
}: {
  products: Product[];
}) {
  const router = useRouter();
  const [productId, setProductId] = useState(
    products[0]?.id.toString() || ""
  );
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const quantity = Number(amount);

    if (!productId || !Number.isInteger(quantity) || quantity <= 0) {
      toast.error("کالا و تعداد معتبر انتخاب کنید.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: Number(productId),
          amount: quantity,
          note,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "افزایش موجودی انجام نشد.");
      }

      toast.success("موجودی با موفقیت افزایش یافت.");
      setAmount("");
      setNote("");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "خطای نامشخص"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      dir="rtl"
      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
    >
      <div className="flex items-center gap-2">
        <Package className="text-emerald-700" />
        <h2 className="font-black text-lg text-slate-800">
          شارژ موجودی انبار
        </h2>
      </div>

      {products.length === 0 ? (
        <p className="text-sm text-slate-500">
          هنوز محصولی برای شارژ وجود ندارد.
        </p>
      ) : (
        <>
          <div>
            <label className="block text-sm font-bold mb-2">
              انتخاب محصول
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full border rounded-xl p-3 bg-slate-50"
              required
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} - موجودی فعلی: {product.stock}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">
              تعداد ورودی
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="مثلاً 50"
              className="w-full border rounded-xl p-3 bg-slate-50"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">
              توضیحات (اختیاری)
            </label>
            <input
              type="text"
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً خرید جدید از تأمین‌کننده"
              className="w-full border rounded-xl p-3 bg-slate-50"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold rounded-xl p-3 flex items-center justify-center gap-2"
          >
            <PlusCircle size={20} />
            {loading ? "در حال ثبت..." : "ثبت ورود کالا به انبار"}
          </button>
        </>
      )}
    </form>
  );
}
