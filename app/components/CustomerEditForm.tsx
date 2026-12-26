"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Tag, FileText } from "lucide-react";

export default function CustomerEditForm({
  userId,
  initialTags,
  initialNotes,
}: {
  userId: string;
  initialTags: string;
  initialNotes: string;
}) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [tags, setTags] = useState(initialTags || "");
  const [notes, setNotes] = useState(initialNotes || "");

  const handleSave = async () => {
    if (tags.length > 500) {
      alert("تعداد کاراکترهای برچسب‌ها نباید بیشتر از ۵۰۰ باشد.");
      return;
    }

    if (notes.length > 2000) {
      alert("یادداشت مدیریتی نباید بیشتر از ۲۰۰۰ کاراکتر باشد.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/customers/${userId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tags,
          adminNotes: notes,
        }),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.error || "ذخیره اطلاعات با خطا مواجه شد."
        );
      }

      alert("اطلاعات مشتری با موفقیت بروزرسانی شد.");

      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "خطا در ذخیره اطلاعات مشتری."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mt-6">
      <h3 className="text-lg font-bold text-slate-800 mb-4">
        یادداشت‌های مدیریتی
      </h3>

      <div className="space-y-4">
        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
            <Tag size={16} className="text-blue-500" />
            برچسب‌ها (با کاما جدا کنید)
          </label>

          <input
            type="text"
            value={tags}
            maxLength={500}
            onChange={(e) => setTags(e.target.value)}
            placeholder="مثلاً: مشتری وفادار, عمده‌فروش"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
          />
        </div>

        <div>
          <label className="flex items-center gap-2 text-sm font-bold text-slate-700 mb-2">
            <FileText size={16} className="text-green-500" />
            یادداشت خصوصی
          </label>

          <textarea
            value={notes}
            maxLength={2000}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="نکات مهم درباره این مشتری..."
            rows={3}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-green-500/20 focus:border-green-500 text-sm resize-none"
          />
        </div>

        <button
          onClick={handleSave}
          disabled={loading}
          className="w-full bg-slate-800 text-white py-3 rounded-xl hover:bg-slate-900 transition-colors font-bold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Save size={18} />
          {loading ? "در حال ذخیره..." : "ذخیره اطلاعات"}
        </button>
      </div>
    </div>
  );
}