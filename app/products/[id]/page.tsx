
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
  Beef,
  ShoppingBasket,
  ChevronRight,
  Star,
  Leaf,
  GlassWater,
  Droplets,
  CupSoda,
  Drumstick,
  Fish,
} from "lucide-react";
import type { Metadata } from "next";
import { auth } from "../../../auth";

function getCategoryIcon(cat: string, name: string) {
  if (cat === "میوه") {
    return (
      <Apple
        size={120}
        className="text-emerald-500 drop-shadow-md"
        strokeWidth={1.5}
      />
    );
  }

  if (cat === "گوشت") {
    if (name.includes("مرغ")) {
      return (
        <Drumstick
          size={120}
          className="text-orange-500 drop-shadow-md"
          strokeWidth={1.5}
        />
      );
    }

    if (name.includes("ماهی")) {
      return (
        <Fish
          size={120}
          className="text-blue-500 drop-shadow-md"
          strokeWidth={1.5}
        />
      );
    }

    return (
      <Beef
        size={120}
        className="text-rose-500 drop-shadow-md"
        strokeWidth={1.5}
      />
    );
  }

  if (cat === "سبزیجات" || cat === "سبزی") {
    return (
      <Leaf
        size={120}
        className="text-green-500 drop-shadow-md"
        strokeWidth={1.5}
      />
    );
  }

  if (cat === "ترشیجات") {
    return (
      <GlassWater
        size={120}
        className="text-amber-500 drop-shadow-md"
        strokeWidth={1.5}
      />
    );
  }

  if (cat === "عسل") {
    return (
      <Droplets
        size={120}
        className="text-yellow-500 drop-shadow-md"
        strokeWidth={1.5}
      />
    );
  }

  if (cat === "آبمیوه") {
    return (
      <CupSoda
        size={120}
        className="text-orange-500 drop-shadow-md"
        strokeWidth={1.5}
      />
    );
  }

  return (
    <ShoppingBasket
      size={120}
      className="text-indigo-500 drop-shadow-md"
      strokeWidth={1.5}
    />
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const productId = Number(id);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    return { title: "محصول یافت نشد" };
  }

  const product = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!product) return { title: "محصول یافت نشد" };

  return {
    title: `${product.name} | هایپر پدیده`,
    description: product.description || `خرید ${product.name} از هایپر پدیده`,
  };
}

export default async function ProductDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const productId = Number(id);

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    notFound();
  }

  const session = await auth();

  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      reviews: {
        include: { user: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product) notFound();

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

    isInWishlist = Boolean(wish);
  }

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

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row mb-8">

          <div className="md:w-1/2 h-64 md:h-auto bg-gray-50 flex items-center justify-center relative p-8">

            {product.image ? (
              <Image
                src={product.image}
                alt={product.name}
                width={500}
                height={500}
                priority
                unoptimized
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              getCategoryIcon(product.category, product.name)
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

                <span className="text-sm text-gray-500">
                  قیمت واحد:
                </span>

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

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">

          <h2 className="text-xl font-bold text-slate-800 mb-6">
            نظرات کاربران
            <span className="text-sm font-normal text-slate-400 mr-2">
              ({product.reviews.length} نظر)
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
              <div className="text-center py-8">
                <Star size={40} className="mx-auto text-slate-200 mb-3" />
                <p className="text-slate-500">
                  هنوز هیچ نظری برای این محصول ثبت نشده است.
                  اولین نفر باشید!
                </p>
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
