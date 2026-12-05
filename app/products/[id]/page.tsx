import { prisma } from "../../../lib/prisma";
import AddToCartButton from "../../components/AddToCartButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Apple, Beef, ShoppingBasket, ChevronRight } from "lucide-react";
import type { Metadata } from "next";

// تابع تولید متادیتای اختصاصی برای هر محصول
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id: Number(id) } });
  
  if (!product) return { title: "محصول یافت نشد | هایپر پدیده" };

  return {
    title: `${product.name} | فروشگاه هایپر پدیده`,
    description: `${product.description} - خرید ${product.name} با بهترین قیمت و ارسال سریع.`,
    openGraph: {
      title: `${product.name} | هایپر پدیده`,
      description: product.description || "",
      images: [{ url: product.image || "/icon-512x512.png" }],
    },
  };
}

export default async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id: Number(id) } });

  if (!product) notFound();

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8" dir="rtl">
      <div className="max-w-4xl mx-auto">
        <Link href="/" className="inline-flex items-center text-sm text-gray-500 hover:text-blue-600 mb-6 transition-colors">
          <ChevronRight size={16} className="ml-1" /> بازگشت به فروشگاه
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row">
          <div className="md:w-1/2 h-64 md:h-auto bg-gray-50 flex items-center justify-center relative p-8">
            {product.image ? (
              <img src={product.image} alt={product.name} className="w-full h-full object-cover rounded-xl" />
            ) : product.category === "میوه" ? (
              <Apple size={120} className="text-green-500 opacity-80" />
            ) : product.category === "گوشت" ? (
              <Beef size={120} className="text-red-500 opacity-80" />
            ) : (
              <ShoppingBasket size={120} className="text-blue-500 opacity-80" />
            )}
            <span className="absolute top-4 right-4 text-xs bg-white/90 backdrop-blur-sm text-gray-700 px-3 py-1 rounded-full shadow-sm border border-gray-100">
              {product.category}
            </span>
          </div>

          <div className="md:w-1/2 p-6 md:p-8 flex flex-col">
            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 mb-4">{product.name}</h1>
            <p className="text-gray-600 leading-relaxed text-sm md:text-base mb-6 flex-grow">
              {product.description || "توضیحاتی برای این محصول ثبت نشده است."}
            </p>

            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-500">موجودی انبار:</span>
                <span className={`font-bold text-sm ${product.stock > 0 ? "text-green-600" : "text-red-600"}`}>
                  {product.stock > 0 ? `${product.stock} عدد` : "ناموجود"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">قیمت واحد:</span>
                <span className="text-xl font-extrabold text-gray-900">
                  {product.price.toLocaleString("fa-IR")} <span className="text-sm font-normal text-gray-500">تومان</span>
                </span>
              </div>
            </div>

            <div className="mt-auto">
              <AddToCartButton product={product} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
