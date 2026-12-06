import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight, Tag } from "lucide-react";
import AddCategoryForm from "../../components/AddCategoryForm";

export default async function AdminCategoriesPage() {
  const categories = await prisma.category.findMany({ orderBy: { id: "asc" } });

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/products" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <h1 className="text-2xl font-black text-slate-800">مدیریت دسته‌بندی‌ها</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <AddCategoryForm />
        </div>
        
        <div className="md:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h2 className="font-bold text-slate-800 mb-4">دسته‌بندی‌های فعلی</h2>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <div key={cat.id} className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg flex items-center gap-2 text-sm text-slate-700">
                  <Tag size={14} className="text-blue-500" />
                  {cat.name}
                </div>
              ))}
              {categories.length === 0 && <p className="text-sm text-slate-500">هیچ دسته‌بندی وجود ندارد.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
