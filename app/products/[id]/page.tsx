import { prisma } from "../../../lib/prisma";
import AddToCartButton from "../../components/AddToCartButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Apple, Beef, ShoppingBasket, ChevronRight } from "lucide-react";

export default async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  // دریافت ID از آدرس
  const { id } = await params;

  // پیدا کردن محصول در دیتابیس
  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
  });

  // اگر محصولی با این ID نبود، صفحه 404 نشان بده
  if (!product) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8" dir="rtl">
      <div className="max-w-4xl mx-auto">
        
        {/* دکمه بازگشت */}
        <Link href="/" className="inline-flex items-center text-sm text-gray-500 hover:text-blue-600 mb-6 transition-colors">
          <ChevronRight size={16} className="ml-1" /> بازگشت به فروشگاه
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row">
          
          {/* بخش تصویر/آیکون بزرگ */}
          <div className="md:w-1/2 h-64 md:h-auto bg-gray-50 flex items-center justify-center relative p-8">
            {product.category === "میوه" ? (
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

          {/* بخش اطلاعات محصول */}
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
