
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Trash2,
  Image as ImageIcon,
  UploadCloud,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

export default function EditProductForm({
  product,
  categories,
}: {
  product: any;
  categories: any[];
}) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    name: product.name,
    description: product.description || "",
    price: product.price,
    category: product.category,
    image: product.image || "",
    stock: product.stock,
  });

  // آپلود تصویر محصول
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

      const result = await res.json();

      if (!res.ok) {
        toast.error(result.error || "خطا در آپلود عکس");
        return;
      }

      if (!result.url) {
        toast.error("آدرس تصویر از سرور دریافت نشد");
        return;
      }

      setFormData((prev) => ({
        ...prev,
        image: result.url,
      }));

      toast.success("عکس با موفقیت آپلود شد");
    } catch (error) {
      console.error("Image upload error:", error);
      toast.error("خطای ارتباط با سرور آپلود");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  // ذخیره تغییرات محصول
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (uploading) {
      toast.error("لطفاً تا پایان آپلود صبر کنید");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success("محصول با موفقیت ویرایش شد");
        router.push("/admin/products");
        router.refresh();
      } else {
        const result = await res.json();
        toast.error(result.error || "خطا در ویرایش محصول");
      }
    } catch (error) {
      console.error(error);
      toast.error("خطای ارتباط با سرور");
    } finally {
      setLoading(false);
    }
  };

  // حذف محصول
  const handleDelete = async () => {
    if (!confirm("آیا از حذف این محصول مطمئن هستید؟")) return;

    setLoading(true);

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("محصول حذف شد");
        router.push("/admin/products");
        router.refresh();
      } else {
        toast.error("خطا در حذف محصول");
      }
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
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">
            نام محصول
          </label>

          <input
            required
            type="text"
            maxLength={191}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
            value={formData.name}
            onChange={(e) =>
              setFormData({
                ...formData,
                name: e.target.value,
              })
            }
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">
            دسته‌بندی
          </label>

          <select
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
            value={formData.category}
            onChange={(e) =>
              setFormData({
                ...formData,
                category: e.target.value,
              })
            }
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">
          توضیحات
        </label>

        <textarea
          rows={2}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 resize-none"
          value={formData.description}
          onChange={(e) =>
            setFormData({
              ...formData,
              description: e.target.value,
            })
          }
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
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
            value={formData.price}
            onChange={(e) =>
              setFormData({
                ...formData,
                price: e.target.value,
              })
            }
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">
            موجودی
          </label>

          <input
            required
            type="number"
            min="0"
            step="1"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
            value={formData.stock}
            onChange={(e) =>
              setFormData({
                ...formData,
                stock: e.target.value,
              })
            }
          />
        </div>
      </div>

      {/* انتخاب یا واردکردن تصویر */}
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
              disabled={uploading || loading}
            />
          </label>

          {formData.image && (
            <span className="text-xs text-green-600 font-bold bg-green-50 px-2 py-1 rounded-lg">
              آدرس تصویر ثبت شده ✓
            </span>
          )}
        </div>

        <input
          type="text"
          dir="ltr"
          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 mt-2 text-left text-xs text-slate-500"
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

      <div className="flex gap-3 pt-4 border-t border-slate-100">
        <button
          disabled={loading || uploading}
          type="submit"
          className="flex-1 bg-[#173F32] text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-[#245642] disabled:bg-slate-400"
        >
          <Save size={18} />
          {loading ? "در حال ذخیره..." : "ذخیره تغییرات"}
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={loading || uploading}
          className="bg-red-50 text-red-600 px-6 rounded-xl font-bold flex items-center justify-center hover:bg-red-100 border border-red-100 disabled:opacity-50"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </form>
  );
}
