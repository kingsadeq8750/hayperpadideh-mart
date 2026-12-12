"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, TicketPercent } from "lucide-react";
import toast from "react-hot-toast";

export default function AdminCouponManager({ coupons }: { coupons: any[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const res = await fetch("/api/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, discountPercent: Number(percent) }),
    });

    const data = await res.json();
    if (res.ok) {
      toast.success("کد تخفیف ساخته شد");
      setCode("");
      setPercent("");
      router.refresh();
    } else {
      toast.error(data.error);
    }
    setLoading(false);
  };

  const handleToggle = async (id: number, currentStatus: boolean) => {
    await fetch("/api/coupons/action", { // 👈 مسیر جدید
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !currentStatus }), // 👈 ID داخل بادی
    });
    router.refresh();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("آیا از حذف این کد مطمئن هستید؟")) return;
    await fetch("/api/coupons/action", { // 👈 مسیر جدید
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }), // 👈 ID داخل بادی
    });
    toast.success("کد حذف شد");
    router.refresh();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* فرم ساخت کد جدید */}
      <div className="md:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-fit">
        <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
          <TicketPercent className="text-blue-500" /> کد تخفیف جدید
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">کد (انگلیسی)</label>
            <input required type="text" value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="مثلاً: WELCOME10"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 text-left dir-ltr" />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">درصد تخفیف</label>
            <input required type="number" min="1" max="100" value={percent} onChange={e => setPercent(e.target.value)} placeholder="10"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20" />
          </div>
          <button disabled={loading} type="submit" className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-900 disabled:opacity-50">
            <Plus size={18} /> {loading ? "..." : "ساخت کد"}
          </button>
        </form>
      </div>

      {/* لیست کدها */}
      <div className="md:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <h2 className="font-bold text-slate-800 mb-4">لیست کدهای تخفیف</h2>
        <div className="space-y-3">
          {coupons.length === 0 ? (
            <p className="text-slate-500 text-center py-6">هیچ کد تخفیفی وجود ندارد.</p>
          ) : (
            coupons.map((coupon) => (
              <div key={coupon.id} className={`flex justify-between items-center p-3 rounded-xl border ${coupon.isActive ? 'border-slate-200 bg-slate-50' : 'border-red-100 bg-red-50/50'}`}>
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-lg font-black tracking-widest dir-ltr text-sm ${coupon.isActive ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700 line-through'}`}>
                    {coupon.code}
                  </span>
                  <span className="text-sm text-slate-600 font-bold">{coupon.discountPercent}٪ تخفیف</span>
                </div>
                
                <div className="flex items-center gap-3">
                  <button onClick={() => handleToggle(coupon.id, coupon.isActive)} 
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${coupon.isActive ? 'bg-green-500' : 'bg-slate-300'}`}>
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${coupon.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                  <button onClick={() => handleDelete(coupon.id)} className="text-red-400 hover:text-red-600 p-2">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
