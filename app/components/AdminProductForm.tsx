
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Image as ImageIcon,
  UploadCloud,
  Loader2,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";

type Category = {
  id: number;
  name: string;
  parentId: number | null;
  children?: Category[];
};

export default function AdminProductForm() {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "",
    image: "",
    stock: "",
  });

  // دریافت دسته‌بندی‌ها
  useEffect(() => {
    let active = true;

    async function loadCategories() {
      try {
        const res = await fetch("/api/categories");

        if (!res.ok) {
          throw new Error("Category loading failed");
        }

        const data = await res.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid categories response");
        }

        if (active) {
          setCategories(data);
        }
      } catch (error) {
        console.error(error);
        toast.error("خطا در دریافت دسته‌بندی‌ها");
      } finally {
        if (active) {
          setCategoriesLoading(false);
        }
      }
    }

    loadCategories();

    return () => {
      active = false;
    };
  }, []);

  // ساخت درخت دسته‌بندی‌ها از اطلاعات API
  const categoryTree = (() => {
    const map = new Map<number, Category>();

    categories.forEach((category) => {
      map.set(category.id, {
        ...category,
        children: [],
      });
    });

    const roots: Category[] = [];

    categories.forEach((category) => {
      const node = map.get(category.id)!;

      if (
        category.parentId !== null &&
        map.has(category.parentId)
      ) {
        map.get(category.parentId)!.children!.push(node);
      } else {
        roots.push(node);
      }
    });

    return roots;
  })();

  // تبدیل درخت به گزینه‌های قابل نمایش در Select
  const flattenCategories = (
    items: Category[],
    level = 0
  ): { id: number; name: string; label: string }[] => {
    return items.flatMap((category) => [
      {
        id: category.id,
        name: category.name,
        label: `${"　".repeat(level)}${level > 0 ? "↳ " : "● "}${category.name}`,
      },
      ...flattenCategories(category.children || [], level + 1),
    ]);
  };

  const categoryOptions = flattenCategories(categoryTree);

  // آپلود عکس
  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setUploading(true);

    const data = new FormData();
    data.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: data,
      });

      const json = await res.json();

      if (!res.ok) {
        toast.error(json.error || "خطا در آپلود عکس");
        return;
      }

      setFormData((prev) => ({
        ...prev,
        image: json.url,
      }));

      toast.success("عکس با موفقیت آپلود شد");
    } catch (error) {
      console.error(error);
      toast.error("خطای شبکه در آپلود عکس");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  // ثبت محصول
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.category) {
      toast.error("لطفاً یک دسته‌بندی انتخاب کنید");
      return;
    }

    if (
      !formData.name.trim() ||
      !formData.description.trim() ||
      Number(formData.price) <= 0 ||
      !Number.isFinite(Number(formData.price)) ||
      !Number.isInteger(Number(formData.stock)) ||
      Number(formData.stock) < 0
    ) {
      toast.error("اطلاعات محصول را به‌درستی وارد کنید");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          name: formData.name.trim(),
          description: formData.description.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "خطا در ثبت محصول");
        return;
      }

      toast.success("محصول با موفقیت اضافه شد!");

      setFormData({
        name: "",
        description: "",
        price: "",
        category: "",
        image: "",
        stock: "",
      });

      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("خطای ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100"
      dir="rtl"
    >
      <h2 className="text-lg font-black text-slate-800 mb-4">
        مشخصات محصول
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">
            نام محصول
          </label>

          <input
            required
            type="text"
            maxLength={191}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500/20 outline-none"
            value={formData.name}
            onChange={(e) =>
              setFormData({
                ...formData,
                name: e.target.value,
              })
            }
            placeholder="مثلاً: انبه آفریقایی"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">
            دسته‌بندی محصول
          </label>

          <div className="relative">
            <select
              required
              disabled={categoriesLoading || categoryOptions.length === 0}
              className="w-full appearance-none bg-slate-50 border border-slate-200 rounded-xl p-3 pl-10 focus:ring-2 focus:ring-emerald-500/20 outline-none disabled:opacity-50"
              value={formData.category}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  category: e.target.value,
                })
              }
            >
              <option value="">
                {categoriesLoading
                  ? "در حال دریافت دسته‌ها..."
                  : "انتخاب دسته‌بندی"}
              </option>

              {categoryOptions.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.label}
                </option>
              ))}
            </select>

            <ChevronDown
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
          </div>

          <p className="text-[11px] text-slate-400 mt-1">
            دسته اصلی و تمام زیردسته‌ها قابل انتخاب هستند.
          </p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">
          توضیحات
        </label>

        <textarea
          required
          rows={2}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none"
          value={formData.description}
          onChange={(e) =>
            setFormData({
              ...formData,
              description: e.target.value,
            })
          }
          placeholder="توضیحات کوتاه محصول..."
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">
            قیمت (تومان)
          </label>

          <input
            required
            type="number"
            min="1"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500/20 outline-none"
            value={formData.price}
            onChange={(e) =>
              setFormData({
                ...formData,
                price: e.target.value,
              })
            }
            placeholder="50000"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">
            موجودی اولیه
          </label>

          <input
            required
            type="number"
            min="0"
            step="1"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-emerald-500/20 outline-none"
            value={formData.stock}
            onChange={(e) =>
              setFormData({
                ...formData,
                stock: e.target.value,
              })
            }
            placeholder="100"
          />
        </div>
      </div>

      {/* آپلود تصویر */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-2">
          <span className="flex items-center gap-2">
            <ImageIcon size={16} className="text-emerald-600" />
            عکس محصول
          </span>
        </label>

        <div className="flex items-center gap-3 flex-wrap">
          <label className="flex items-center gap-2 bg-emerald-50 text-emerald-800 px-4 py-2.5 rounded-xl cursor-pointer hover:bg-emerald-100 transition-colors text-sm font-bold">
            {uploading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <UploadCloud size={18} />
            )}

            {uploading
              ? "در حال آپلود..."
              : "انتخاب عکس از گالری"}

            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
              disabled={uploading}
            />
          </label>

          {formData.image && (
            <span className="text-xs text-green-600 font-bold bg-green-50 px-2 py-1 rounded-lg">
              عکس آپلود شد ✓
            </span>
          )}
        </div>

        <input
          type="text"
          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 mt-2 text-left text-xs text-slate-500"
          dir="ltr"
          value={formData.image}
          onChange={(e) =>
            setFormData({
              ...formData,
              image: e.target.value,
            })
          }
          placeholder="یا لینک عکس را وارد کنید..."
        />
      </div>

      <button
        disabled={
          loading ||
          uploading ||
          categoriesLoading ||
          categoryOptions.length === 0
        }
        type="submit"
        className="w-full bg-[#173F32] text-white py-4 rounded-xl hover:bg-[#245642] transition-all font-bold mt-4 disabled:bg-slate-400 text-lg"
      >
        {loading ? "در حال ذخیره..." : "ثبت نهایی محصول"}
      </button>
    </form>
  );
}
