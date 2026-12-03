"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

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
        router.push("/"); // هدایت به صفحه اصلی برای دیدن محصول
        router.refresh(); // رفرش کش برای نمایش محصول جدید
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
    <div className="max-w-2xl mx-auto p-6 mt-10 bg-white rounded-xl shadow-lg border border-gray-100" dir="rtl">
      <div className="flex justify-between items-center mb-6"><h1 className="text-2xl font-bold text-gray-800 text-center">پنل مدیریت محصولات</h1><Link href="/admin/orders" className="bg-blue-100 text-blue-700 px-4 py-2 rounded-lg text-sm font-bold">مشاهده سفارشات</Link></div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">نام محصول</label>
          <input required type="text" className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500" 
            value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="مثلاً: سیب سبز" />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات</label>
          <textarea required className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500" rows={2}
            value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="توضیحات کوتاه..." />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">قیمت (تومان)</label>
            <input required type="number" className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500" 
              value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} placeholder="مثلاً: 50000" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">موجودی</label>
            <input required type="number" className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500" 
              value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})} placeholder="مثلاً: 100" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">دسته‌بندی</label>
          <select className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500"
            value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
            <option value="میوه">میوه</option>
            <option value="گوشت">گوشت</option>
            <option value="سبزیجات">سبزیجات</option>
            <option value="لبنیات">لبنیات</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">آدرس تصویر (اختیاری)</label>
          <input type="text" className="w-full border border-gray-300 rounded-lg p-2 focus:ring-blue-500 focus:border-blue-500" 
            value={formData.image} onChange={(e) => setFormData({...formData, image: e.target.value})} placeholder="/images/new-fruit.jpg" />
        </div>

        <button disabled={loading} type="submit" className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition-colors font-bold mt-4 disabled:bg-gray-400">
          {loading ? "در حال ذخیره..." : "ثبت محصول جدید"}
        </button>
      </form>
    </div>
  );
}
