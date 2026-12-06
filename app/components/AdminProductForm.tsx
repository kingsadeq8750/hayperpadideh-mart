"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Image as ImageIcon, UploadCloud, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminProductForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [categories, setCategories] = useState<{id: number, name: string}[]>([]);
  
  const [formData, setFormData] = useState({
    name: "", description: "", price: "", category: "", image: "", stock: "",
  });

  // دریافت دسته‌ها از API
  useEffect(() => {
    fetch("/api/categories")
      .then(res => res.json())
      .then(data => {
        setCategories(data);
        if (data.length > 0) setFormData(prev => ({ ...prev, category: data[0].name }));
      });
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const data = new FormData();
    data.append("file", file);

    try {
      const res = await fetch("/api/upload", { method: "POST", body: data });
      const json = await res.json();
      
      if (res.ok) {
        setFormData({ ...formData, image: json.url });
        toast.success("عکس با موفقیت آپلود شد");
      } else {
        toast.error(json.error || "خطا در آپلود عکس");
      }
    } catch (error) {
      toast.error("خطای شبکه در آپلود (حجم عکس زیاد است؟)");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.category) return toast.error("لطفاً یک دسته‌بندی انتخاب کنید");
    
    setLoading(true);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        toast.success("✅ محصول با موفقیت اضافه شد!");
        setFormData({ name: "", description: "", price: "", category: categories[0]?.name || "", image: "", stock: "" });
        router.refresh();
      } else {
        toast.error("❌ خطا در ثبت محصول");
      }
    } catch (error) {
      toast.error("❌ خطای شبکه");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <h2 className="text-lg font-bold text-slate-800 mb-4">مشخصات محصول</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">نام محصول</label>
          <input required type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20" 
            value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="مثلاً: سیب سبز" />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">دسته‌بندی</label>
          <select required className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20"
            value={formData.category} onChange={(e) => setFormData({...formData, category: e.target.value})}>
            {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1">توضیحات</label>
        <textarea required className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 resize-none" rows={2}
          value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="توضیحات کوتاه..." />
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">قیمت (تومان)</label>
          <input required type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20" 
            value={formData.price} onChange={(e) => setFormData({...formData, price: e.target.value})} placeholder="50000" />
        </div>
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">موجودی اولیه</label>
          <input required type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20" 
            value={formData.stock} onChange={(e) => setFormData({...formData, stock: e.target.value})} placeholder="100" />
        </div>
      </div>

      {/* بخش آپلود عکس */}
      <div>
        <label className="block text-sm font-bold text-slate-700 mb-1 flex items-center gap-2">
          <ImageIcon size={16} className="text-blue-500" /> عکس محصول
        </label>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2.5 rounded-xl cursor-pointer hover:bg-blue-100 transition-colors text-sm font-bold">
            {uploading ? <Loader2 size={18} className="animate-spin" /> : <UploadCloud size={18} />}
            {uploading ? "در حال آپلود..." : "انتخاب عکس از گالری"}
            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
          </label>
          {formData.image && (
            <span className="text-xs text-green-600 font-bold bg-green-50 px-2 py-1 rounded-lg">عکس آپلود شد ✓</span>
          )}
        </div>
        <input type="text" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 mt-2 text-left text-xs text-slate-400 dir-ltr" 
          value={formData.image} onChange={(e) => setFormData({...formData, image: e.target.value})} placeholder="یا لینک عکس را اینجا وارد کنید..." />
      </div>

      <button disabled={loading || uploading} type="submit" className="w-full bg-pink-600 text-white py-4 rounded-xl hover:bg-pink-700 shadow-lg shadow-pink-200 transition-all font-bold mt-4 disabled:bg-slate-400 text-lg">
        {loading ? "در حال ذخیره..." : "ثبت نهایی محصول"}
      </button>
    </form>
  );
}
