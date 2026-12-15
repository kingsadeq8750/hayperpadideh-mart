
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle, Tag, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";

type Category = {
  id: number;
  name: string;
  parentId: number | null;
  children?: Category[];
};

export default function AddCategoryForm({
  categories = [],
}: {
  categories?: Category[];
}) {
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [loading, setLoading] = useState(false);

  const router = useRouter();

  // ساخت فهرست درختی برای انتخاب دسته والد
  const flattenCategories = (
    items: Category[],
    level = 0
  ): { id: number; label: string }[] => {
    return items.flatMap((category) => [
      {
        id: category.id,
        label: `${"　".repeat(level)}${level > 0 ? "↳ " : "● "}${category.name}`,
      },
      ...flattenCategories(category.children || [], level + 1),
    ]);
  };

  const categoryOptions = flattenCategories(
    categories.filter((category) => category.parentId === null)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error("نام دسته‌بندی را وارد کنید");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          parentId: parentId || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "خطا در ثبت دسته‌بندی");
        return;
      }

      toast.success(
        parentId
          ? "زیردسته با موفقیت اضافه شد"
          : "دسته اصلی با موفقیت اضافه شد"
      );

      setName("");
      setParentId("");
      router.refresh();
    } catch (error) {
      console.error("Add category failed:", error);
      toast.error("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100"
      dir="rtl"
    >
      <div className="flex items-center gap-2 mb-5">
        <div className="bg-emerald-50 text-emerald-700 p-2 rounded-xl">
          <Tag size={20} />
        </div>

        <h2 className="font-bold text-slate-800">
          افزودن دسته‌بندی جدید
        </h2>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            نام دسته‌بندی
          </label>

          <input
            required
            type="text"
            maxLength={191}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثلاً: میوه گرمسیری"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">
            دسته والد
            <span className="text-slate-400 font-normal mr-1">
              (اختیاری)
            </span>
          </label>

          <div className="relative">
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl p-3 pl-10 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all"
            >
              <option value="">بدون والد (دسته اصلی)</option>

              {categoryOptions.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>

            <ChevronDown
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>
        </div>

        <div className="bg-emerald-50 rounded-xl p-3 text-xs text-emerald-800 leading-6">
          {parentId
            ? "این دسته به‌عنوان زیردسته والد انتخاب‌شده ثبت خواهد شد."
            : "این دسته به‌عنوان یک دسته اصلی ثبت خواهد شد."}
        </div>

        <button
          disabled={loading}
          type="submit"
          className="w-full bg-[#173F32] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#245642] transition-colors disabled:opacity-50"
        >
          <PlusCircle size={18} />

          {loading ? "در حال ثبت..." : "ثبت دسته‌بندی"}
        </button>
      </div>
    </form>
  );
}
