import { prisma } from "../../../../../lib/prisma";
import { notFound } from "next/navigation";
import EditProductForm from "../../../../components/EditProductForm";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id: Number(id) } });
  const categories = await prisma.category.findMany();

  if (!product) notFound();

  return (
    <div className="max-w-2xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/products" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <h1 className="text-2xl font-black text-slate-800">ویرایش محصول</h1>
      </div>
      <EditProductForm product={product} categories={categories} />
    </div>
  );
}
