"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

export default function EditProductForm({ product, categories }: { product: any, categories: any[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: product.name,
    description: product.description || "",
    price: product.price,
    category: product.category,
    image: product.image || "",
    stock: product.stock,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch(`/api/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    if (res.ok) {
      toast.success("محصول با موفقیت ویرایش شد");
      router.push("/admin/products");
      router.refresh();
    } else {
      toast.error("خطا در ویرایش محصول");
    }
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!confirm("آیا از حذف این محصول مطمئن هستید؟")) return;
    setLoading(true);
    const res = await fetch(`/api/products/${product.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("محصول حذف شد");
      router.push("/admin/products");
      router.refresh();
    } else {
      toast.error("خطا در حذف محصول");
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">نام محصول</label>
          <input required type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3" 
            value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">دسته‌بندی</label>
          <select className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3"
            value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
            {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">توضیحات</label>
        <textarea className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 resize-none" rows={2}
          value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">قیمت (تومان)</label>
          <input required type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3" 
            value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">موجودی</label>
          <input required type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3" 
            value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})} />
        </div>
      </div>
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">لینک عکس</label>
        <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-left dir-ltr" 
          value={formData.image} onChange={(e) => setFormData({...formData, image: e.target.value})} placeholder="https://..." />
      </div>

      <div className="flex gap-3 pt-4 border-t border-slate-100">
        <button disabled={loading} type="submit" className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700">
          <Save size={18} /> {loading ? "..." : "ذخیره تغییرات"}
        </button>
        <button type="button" onClick={handleDelete} disabled={loading} className="bg-red-50 text-red-600 px-6 rounded-xl font-bold flex items-center justify-center hover:bg-red-100 border border-red-100">
          <Trash2 size={18} />
        </button>
      </div>
    </form>
  );
}
