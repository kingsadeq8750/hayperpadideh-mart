import { prisma } from "../../../lib/prisma";
import AddToCartButton from "../../components/AddToCartButton";
import WishlistButton from "../../components/WishlistButton";
import ReviewForm from "../../components/ReviewForm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Apple, Beef, ShoppingBasket, ChevronRight, Star } from "lucide-react";
import type { Metadata } from "next";
import { auth } from "../../../auth";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id: Number(id) } });
  if (!product) return { title: "محصول یافت نشد" };
  return { title: `${product.name} | هایپر پدیده`, description: product.description };
}

export default async function ProductDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  
  const product = await prisma.product.findUnique({ 
    where: { id: Number(id) },
    include: {
      reviews: {
        include: { user: true },
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!product) notFound();

  // بررسی اینکه آیا کاربر این محصول را در علاقه‌مندی‌ها دارد یا نه
  let isInWishlist = false;
  if (session?.user) {
    const wish = await prisma.wishlist.findUnique({
      where: { userId_productId: { userId: session.user.id, productId: product.id } }
    });
    if (wish) isInWishlist = true;
  }

  // محاسبه میانگین امتیاز
  const avgRating = product.reviews.length > 0 
    ? (product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length).toFixed(1)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8" dir="rtl">
      <div className="max-w-4xl mx-auto">
        <Link href="/" className="inline-flex items-center text-sm text-gray-500 hover:text-blue-600 mb-6 transition-colors">
          <ChevronRight size={16} className="ml-1" /> بازگشت
        </Link>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row mb-8">
          <div className="md:w-1/2 h-64 md:h-auto bg-gray-50 flex items-center justify-center relative p-8">
            {product.image ? (
              <img src={product.image} alt={product.name} className="w-full h-full object-cover rounded-xl" />
            ) : product.category === "میوه" ? (
              <Apple size={120} className="text-green-500 opacity-80" />
            ) : (
              <ShoppingBasket size={120} className="text-blue-500 opacity-80" />
            )}
            <div className="absolute top-4 left-4">
              <WishlistButton productId={product.id} initialIsInWishlist={isInWishlist} />
            </div>
          </div>

          <div className="md:w-1/2 p-6 md:p-8 flex flex-col">
            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 mb-2">{product.name}</h1>
            <div className="flex items-center gap-2 mb-4">
              <div className="flex" dir="ltr">
                {[1,2,3,4,5].map(s => <Star key={s} size={16} className={s <= Number(avgRating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} />)}
              </div>
              <span className="text-sm text-gray-500">({product.reviews.length} نظر)</span>
            </div>
            
            <p className="text-gray-600 leading-relaxed text-sm mb-6 flex-grow">{product.description}</p>

            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">قیمت واحد:</span>
                <span className="text-xl font-extrabold text-gray-900">{product.price.toLocaleString("fa-IR")} <span className="text-sm font-normal text-gray-500">تومان</span></span>
              </div>
            </div>

            <div className="mt-auto">
              <AddToCartButton product={product} />
            </div>
          </div>
        </div>

        {/* بخش نظرات */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-slate-800 mb-4">نظرات کاربران</h2>
          <ReviewForm productId={product.id} />
          
          <div className="space-y-4 mt-6">
            {product.reviews.map((review) => (
              <div key={review.id} className="border-b border-slate-100 pb-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-sm text-slate-800">{review.user.name || "کاربر"}</span>
                  <div className="flex" dir="ltr">
                    {[1,2,3,4,5].map(s => <Star key={s} size={12} className={s <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} />)}
                  </div>
                </div>
                <p className="text-sm text-slate-600">{review.comment}</p>
                <span className="text-xs text-slate-400 mt-2 block">{new Date(review.createdAt).toLocaleDateString("fa-IR")}</span>
              </div>
            ))}
            {product.reviews.length === 0 && <p className="text-sm text-slate-500 text-center py-4">هنوز نظری ثبت نشده است.</p>}
          </div>
        </div>

      </div>
    </div>
  );
}
