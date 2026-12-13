"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, Box } from "lucide-react";
import toast from "react-hot-toast";

type Product = {
  id: number;
  name: string;
  stock: number;
};

type Props = {
  products: Product[];
};

export default function InventoryRestockForm({ products }: Props) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [productId, setProductId] = useState(
    products[0]?.id.toString() || ""
  );
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) return;

    const qty = Number(amount);
    const selectedProductId = Number(productId);

    if (
      !Number.isInteger(selectedProductId) ||
      selectedProductId <= 0 ||
      !Number.isInteger(qty) ||
      qty <= 0
    ) {
      toast.error("اطلاعات وارد شده معتبر نیست.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: selectedProductId,
          amount: qty,
          note: note.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "خطا در شارژ انبار");
      }

      toast.success(
        data.message || "موجودی با موفقیت اضافه شد."
      );

      setAmount("");
      setNote("");

      router.refresh();

    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "خطا در ارتباط با سرور";

      toast.error(message);

    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit"
    >
      <h2 className="font-bold text-slate-800 mb-5 flex items-center gap-2">
        <Box className="text-blue-500" size={22} />
        شارژ انبار
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">

        {/* انتخاب محصول */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            انتخاب محصول
          </label>

          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-sm outline-none focus:border-blue-500"
            required
            disabled={loading || products.length === 0}
          >
            {products.length === 0 ? (
              <option value="">محصولی وجود ندارد</option>
            ) : (
              products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} (موجودی: {product.stock})
                </option>
              ))
            )}
          </select>
        </div>

        {/* تعداد ورودی */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            تعداد ورودی
          </label>

          <input
            required
            type="number"
            min="1"
            step="1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="مثلاً: 50"
            className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-sm outline-none focus:border-blue-500"
            disabled={loading || products.length === 0}
          />
        </div>

        {/* توضیحات */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            توضیحات (اختیاری)
          </label>

          <input
            type="text"
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="مثلاً: خرید از میدان"
            className="w-full bg-slate-50 border border-slate-200 p-3 rounded-xl text-sm outline-none focus:border-blue-500"
            disabled={loading || products.length === 0}
          />
        </div>

        {/* دکمه ثبت */}
        <button
          disabled={loading || products.length === 0}
          type="submit"
          className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-900 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <PlusCircle size={18} />

          {loading
            ? "در حال ثبت..."
            : "افزودن به انبار"}
        </button>

      </form>
    </div>
  );
}