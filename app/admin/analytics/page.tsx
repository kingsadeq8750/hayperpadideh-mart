
import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import { ArrowRight, Eye, TrendingUp } from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function AdminAnalyticsPage() {
  const session = await auth();

  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/admin/orders");

  // دریافت تعداد کل بازدیدها و ۱۰ محصول پربازدید
  const [totalViews, viewGroups] = await Promise.all([
    prisma.productView.count(),

    prisma.productView.groupBy({
      by: ["productId"],
      _count: {
        productId: true,
      },
      orderBy: {
        _count: {
          productId: "desc",
        },
      },
      take: 10,
    }),
  ]);

  const productIds = viewGroups.map((item) => item.productId);

  const products = await prisma.product.findMany({
    where: {
      id: { in: productIds },
    },
  });

  const sortedProducts = viewGroups
    .map((item) => ({
      product: products.find(
        (product) => product.id === item.productId
      ),
      views: item._count.productId,
    }))
    .filter(
      (item): item is {
        product: (typeof products)[number];
        views: number;
      } => Boolean(item.product)
    );

  return (
    <div
      className="max-w-4xl mx-auto p-4 md:p-8 mb-24"
      dir="rtl"
    >
      {/* سربرگ */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/admin"
          className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors"
        >
          <ArrowRight size={20} />
        </Link>

        <div>
          <h1 className="text-2xl font-black text-slate-800">
            تحلیل رفتار کاربران
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            بررسی میزان علاقه مشتریان به محصولات
          </p>
        </div>
      </div>

      {/* کارت تعداد بازدید */}
      <div className="bg-blue-50 border border-blue-200 p-6 rounded-2xl mb-8 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-blue-600 text-white p-3 rounded-xl">
            <Eye size={28} />
          </div>

          <div>
            <h2 className="text-lg font-bold text-blue-900">
              کل بازدیدهای ثبت شده
            </h2>
            <p className="text-sm text-blue-700 mt-1">
              مجموع بازدید صفحات محصولات
            </p>
          </div>
        </div>

        <span className="text-3xl font-black text-blue-700">
          {totalViews.toLocaleString("fa-IR")}
        </span>
      </div>

      {/* فهرست محصولات پربازدید */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

        <div className="p-4 border-b border-slate-100 bg-slate-50">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <TrendingUp className="text-green-500" size={20} />
            ۱۰ محصول پربازدید
          </h2>
        </div>

        <div className="divide-y divide-slate-100">

          {sortedProducts.length === 0 ? (
            <div className="p-10 text-center text-slate-500">
              هنوز هیچ بازدیدی ثبت نشده است.
            </div>
          ) : (
            sortedProducts.map(({ product, views }, index) => (
              <div
                key={product.id}
                className="flex items-center justify-between gap-3 p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">

                  <div
                    className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center font-black text-sm ${
                      index === 0
                        ? "bg-yellow-100 text-yellow-700"
                        : index === 1
                        ? "bg-slate-200 text-slate-700"
                        : index === 2
                        ? "bg-orange-100 text-orange-700"
                        : "bg-slate-50 text-slate-400"
                    }`}
                  >
                    {index + 1}
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 text-sm truncate">
                      {product.name}
                    </h3>

                    <p className="text-xs text-slate-500 mt-1">
                      {product.category}
                    </p>
                  </div>

                </div>

                <div className="flex items-center gap-3 shrink-0">

                  <div className="text-left hidden sm:block">
                    <span className="block text-[10px] text-slate-400 mb-1">
                      قیمت
                    </span>
                    <span className="font-bold text-xs text-slate-700">
                      {product.price.toLocaleString("fa-IR")} ت
                    </span>
                  </div>

                  <div className="bg-blue-50 text-blue-700 px-3 py-2 rounded-lg font-black text-sm flex items-center gap-1">
                    <Eye size={14} />
                    {views.toLocaleString("fa-IR")}
                  </div>

                </div>
              </div>
            ))
          )}

        </div>
      </div>

      <p className="text-xs text-slate-400 mt-4 text-center">
        آمار فوق بر اساس تعداد درخواست‌های ثبت‌شده برای صفحات محصولات است.
      </p>

    </div>
  );
}
