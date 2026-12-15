
import { prisma } from "../../../lib/prisma";
import AddToCartButton from "../../components/AddToCartButton";
import WishlistButton from "../../components/WishlistButton";
import ReviewForm from "../../components/ReviewForm";
import ProductViewTracker from "../../components/ProductViewTracker";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import {
  Apple,
  ShoppingBasket,
  ChevronRight,
  Star,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import type { Metadata } from "next";
import { auth } from "../../../auth";

const baseUrl = "https://hayperpadideh-mart.vercel.app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
  });

  if (!product) return { title: "محصول یافت نشد" };

  const imageUrl = product.image
    ? product.image.startsWith("http")
      ? product.image
      : `${baseUrl}${product.image}`
    : `${baseUrl}/icon-512x512.png`;

  return {
    title: `${product.name} | هایپر پدیده`,
    description: `${product.description || ""} - خرید ${product.name} با بهترین قیمت.`,
    openGraph: {
      title: `${product.name} | هایپر پدیده`,
      description: product.description || "",
      images: [{ url: imageUrl }],
      type: "article",
    },
  };
}

export default async function ProductDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
    include: {
      reviews: {
        include: { user: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product) notFound();

  // ثبت بازدید محصول
  // دریافت ۴ محصول مشابه از همان دسته‌بندی
  const relatedProducts = await prisma.product.findMany({
    where: {
      category: product.category,
      id: { not: product.id },
      isActive: true,
    },
    take: 4,
  });

  // بررسی علاقه‌مندی کاربر
  let isInWishlist = false;

  if (session?.user) {
    const wish = await prisma.wishlist.findUnique({
      where: {
        userId_productId: {
          userId: session.user.id,
          productId: product.id,
        },
      },
    });

    if (wish) isInWishlist = true;
  }

  // محاسبه میانگین امتیاز
  const avgRating =
    product.reviews.length > 0
      ? (
          product.reviews.reduce((sum, r) => sum + r.rating, 0) /
          product.reviews.length
        ).toFixed(1)
      : 0;

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8" dir="rtl">
      <ProductViewTracker productId={product.id} />

      <div className="max-w-4xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center text-sm text-gray-500 hover:text-blue-600 mb-6 transition-colors"
        >
          <ChevronRight size={16} className="ml-1" />
          بازگشت
        </Link>

        {/* اطلاعات اصلی محصول */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row mb-8">
          <div className="md:w-1/2 h-64 md:h-auto bg-gray-50 flex items-center justify-center relative p-8">
            {product.image ? (
              <Image
                src={product.image}
                alt={product.name}
                width={500}
                height={500}
                unoptimized
                className="w-full h-full object-cover rounded-xl"
                priority
              />
            ) : product.category === "میوه" ? (
              <Apple size={120} className="text-green-500 opacity-80" />
            ) : (
              <ShoppingBasket
                size={120}
                className="text-blue-500 opacity-80"
              />
            )}

            <div className="absolute top-4 left-4">
              <WishlistButton
                productId={product.id}
                initialIsInWishlist={isInWishlist}
              />
            </div>
          </div>

          <div className="md:w-1/2 p-6 md:p-8 flex flex-col">
            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 mb-2">
              {product.name}
            </h1>

            <div className="flex items-center gap-2 mb-4">
              <div className="flex" dir="ltr">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    size={18}
                    className={
                      s <= Number(avgRating)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300"
                    }
                  />
                ))}
              </div>

              <span className="text-sm font-bold text-slate-700">
                {avgRating}
              </span>

              <span className="text-sm text-gray-500">
                ({product.reviews.length} نظر)
              </span>
            </div>

            <p className="text-gray-600 leading-relaxed text-sm mb-6 flex-grow">
              {product.description}
            </p>

            <div className="bg-gray-50 rounded-xl p-4 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">قیمت واحد:</span>

                <span className="text-xl font-extrabold text-gray-900">
                  {product.price.toLocaleString("fa-IR")}
                  <span className="text-sm font-normal text-gray-500">
                    {" "}تومان
                  </span>
                </span>
              </div>
            </div>

            <div className="mt-auto">
              <AddToCartButton product={product} />
            </div>
          </div>
        </div>

        {/* محصولات مشابه */}
        {relatedProducts.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
              <Sparkles className="text-yellow-500" size={20} />
              محصولات مشابه
            </h2>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {relatedProducts.map((rp) => (
                <Link
                  href={`/products/${rp.id}`}
                  key={rp.id}
                  className="bg-white rounded-2xl border border-slate-100 p-3 flex flex-col group hover:shadow-lg transition-all"
                >
                  <div className="h-32 bg-slate-50 rounded-xl flex items-center justify-center relative mb-3 overflow-hidden">
                    {rp.image ? (
                      <Image
                        src={rp.image}
                        alt={rp.name}
                        width={150}
                        height={150}
                        unoptimized
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                      />
                    ) : rp.category === "میوه" ? (
                      <Apple size={32} className="text-green-500" />
                    ) : (
                      <ShoppingBasket
                        size={32}
                        className="text-blue-500"
                      />
                    )}
                  </div>

                  <h3 className="text-xs md:text-sm font-bold text-slate-800 mb-2 line-clamp-1">
                    {rp.name}
                  </h3>

                  <div className="mt-auto flex items-center justify-between">
                    <span className="text-xs md:text-sm font-black text-slate-800">
                      {rp.price.toLocaleString("fa-IR")}
                      <span className="text-[10px] font-normal text-slate-500">
                        {" "}ت
                      </span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* نظرات کاربران */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            نظرات کاربران

            <span className="text-sm font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
              {product.reviews.length} نظر
            </span>
          </h2>

          <ReviewForm productId={product.id} />

          <div className="space-y-6 mt-8">
            {product.reviews.map((review) => (
              <div
                key={review.id}
                className="border-b border-slate-100 pb-6 last:border-0"
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-3">
                    <div className="bg-slate-100 p-2 rounded-full text-slate-500 font-bold text-sm">
                      {review.user.name?.charAt(0) || "ک"}
                    </div>

                    <div>
                      <span className="font-bold text-sm text-slate-800 block">
                        {review.user.name || "کاربر هایپر"}
                      </span>

                      <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <CheckCircle2
                          size={12}
                          className="text-green-500"
                        />
                        خریدار محصول
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <div className="flex" dir="ltr">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={14}
                          className={
                            s <= review.rating
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-200"
                          }
                        />
                      ))}
                    </div>

                    <span className="text-[10px] text-slate-400 mt-1">
                      {new Date(review.createdAt).toLocaleDateString("fa-IR")}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-600 mt-3 bg-slate-50 p-3 rounded-xl">
                  {review.comment}
                </p>
              </div>
            ))}

            {product.reviews.length === 0 && (
              <p className="text-sm text-slate-500 text-center py-4">
                هنوز نظری ثبت نشده است.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
