import AdminProductForm from "../../../components/AdminProductForm";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function NewProductPage() {
  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/products" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <h1 className="text-2xl font-black text-slate-800">افزودن محصول جدید</h1>
      </div>
      <AdminProductForm />
    </div>
  );
}
