"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusCircle } from "lucide-react";
import toast from "react-hot-toast";

export default function AddCategoryForm() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    setLoading(true);

    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();

    if (res.ok) {
      toast.success("دسته‌بندی اضافه شد");
      setName("");
      router.refresh();
    } else {
      toast.error(data.error || "خطا در ثبت");
    }
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <h2 className="font-bold text-slate-800 mb-4">افزودن دسته جدید</h2>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1">نام دسته</label>
          <input required type="text" value={name} onChange={e => setName(e.target.value)} placeholder="مثلاً: لبنیات" 
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500" />
        </div>
        <button disabled={loading} type="submit" className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-900 transition-colors disabled:opacity-50">
          <PlusCircle size={18} />
          {loading ? "در حال ثبت..." : "ثبت دسته‌بندی"}
        </button>
      </div>
    </form>
  );
}
