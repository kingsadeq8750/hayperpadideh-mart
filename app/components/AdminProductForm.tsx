"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon } from "lucide-react";

export default function AdminProductForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "", description: "", price: "", category: "میوه", image: "", stock: "",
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
    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <h2 className="text-lg font-bold text-slate-800 mb-4">افزودن محصول جدید</h2>
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">نام محصول</label>
        <input required type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" 
          value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="مثلاً: سیب سبز" />
      </div>
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">توضیحات</label>
        <textarea required className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none" rows={2}
          value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="توضیحات کوتاه..." />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">قیمت (تومان)</label>
          <input required type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" 
            value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} placeholder="50000" />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">موجودی</label>
          <input required type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" 
            value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})} placeholder="100" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">دسته‌بندی</label>
        <select className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
          <option value="میوه">میوه</option>
          <option value="گوشت">گوشت</option>
          <option value="سبزیجات">سبزیجات</option>
          <option value="ترشیجات">ترشیجات</option>
          <option value="عسل">عسل</option>
          <option value="آبمیوه">آبمیوه</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1 flex items-center gap-2">
          <ImageIcon size={16} className="text-blue-500" /> لینک عکس (اختیاری)
        </label>
        <input type="url" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-left" dir="ltr"
          value={formData.image} onChange={(e) => setFormData({...formData, image: e.target.value})} placeholder="https://..." />
      </div>
      <button disabled={loading} type="submit" className="w-full bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all font-bold mt-4 disabled:bg-slate-400">
        {loading ? "در حال ذخیره..." : "ثبت محصول جدید"}
      </button>
    </form>
  );
}
