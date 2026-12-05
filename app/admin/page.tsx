"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Package, Image as ImageIcon } from "lucide-react";

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category: "میوه",
    image: "",
    stock: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        alert("✅ محصول با موفقیت اضافه شد!");
        setFormData({ name: "", description: "", price: "", category: "میوه", image: "", stock: "" });
        router.push("/"); 
        router.refresh();
      } else {
        alert("❌ خطا در ثبت محصول");
      }
    } catch (error) {
      alert("❌ خطای شبکه");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 mt-4 bg-white rounded-2xl shadow-sm border border-slate-100 mb-20" dir="rtl">
      
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100">
        <h1 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Package className="text-blue-600" />
          پنل مدیریت محصولات
        </h1>
        <Link href="/admin/orders" className="bg-blue-50 text-blue-700 px-4 py-2 rounded-xl text-sm font-bold hover:bg-blue-100 transition-colors">
          مشاهده سفارشات
        </Link>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">نام محصول</label>
          <input required type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
            value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="مثلاً: سیب سبز" />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">توضیحات</label>
          <textarea required className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none" rows={2}
            value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="توضیحات کوتاه..." />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">قیمت (تومان)</label>
            <input required type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
              value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} placeholder="مثلاً: 50000" />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">موجودی</label>
            <input required type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all" 
              value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})} placeholder="مثلاً: 100" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">دسته‌بندی</label>
          <select className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
            <option value="میوه">میوه</option>
            <option value="گوشت">گوشت</option>
            <option value="سبزیجات">سبزیجات</option>
            <option value="سبزی">سبزی</option>
            <option value="ترشیجات">ترشیجات</option>
            <option value="عسل">عسل</option>
            <option value="آبمیوه">آبمیوه</option>
          </select>
        </div>

        {/* فیلد جدید: لینک عکس */}
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1 flex items-center gap-2">
            <ImageIcon size={16} className="text-blue-500" />
            لینک عکس (اختیاری)
          </label>
          <input type="url" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-left" dir="ltr"
            value={formData.image} onChange={(e) => setFormData({...formData, image: e.target.value})} placeholder="https://example.com/image.jpg" />
          <p className="text-xs text-slate-400 mt-1">اگر خالی بگذارید، آیکون پیش‌فرض دسته‌بندی نمایش داده می‌شود.</p>
        </div>

        <button disabled={loading} type="submit" className="w-full bg-blue-600 text-white py-4 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all font-bold mt-4 disabled:bg-slate-400">
          {loading ? "در حال ذخیره..." : "ثبت محصول جدید"}
        </button>
      </form>
    </div>
  );
}
