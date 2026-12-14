
import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import ProductToggle from "../../components/ProductToggle";
import {
  ArrowRight,
  Plus,
  Apple,
  Search,
  Edit,
  Tag,
  QrCode,
} from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const session = await auth();

  if (
    !session?.user ||
    !["ADMIN", "STAFF"].includes(session.user.role)
  ) {
    redirect("/login");
  }

  const isAdmin = session.user.role === "ADMIN";

  const params = await searchParams;
  const search = params.q || "";
  const categoryFilter = params.category || "";

  const whereClause: any = {};

  if (search) {
    whereClause.name = { contains: search };
  }

  if (categoryFilter) {
    whereClause.category = categoryFilter;
  }

  const products = await prisma.product.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
  });

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
  });

  return (
    <div
      className="max-w-4xl mx-auto p-4 md:p-8 mb-24"
      dir="rtl"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link
            href={isAdmin ? "/admin" : "/admin/orders"}
            className="bg-slate-100 p-2 rounded-xl text-slate-600"
          >
            <ArrowRight size={20} />
          </Link>

          <h1 className="text-2xl font-black text-slate-800">
            محصولات
          </h1>
        </div>

        {isAdmin && (
          <Link
            href="/admin/categories"
            className="bg-slate-800 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2"
          >
            <Tag size={16} />
            مدیریت دسته‌ها
          </Link>
        )}
      </div>

      <form className="mb-6 relative max-w-md">
        <input
          type="text"
          name="q"
          defaultValue={search}
          placeholder="جستجوی محصول..."
          className="w-full bg-white border border-slate-200 rounded-xl py-3 pr-10 pl-4 text-sm focus:outline-none focus:border-blue-500 shadow-sm"
        />

        <Search
          className="absolute right-3 top-3.5 text-slate-400"
          size={18}
        />
      </form>

      <div className="flex overflow-x-auto gap-2 mb-6 pb-2 scrollbar-hide">
        <Link
          href={`/admin/products${search ? `?q=${encodeURIComponent(search)}` : ""}`}
          className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap border-2 ${
            categoryFilter === ""
              ? "bg-slate-800 text-white border-slate-800"
              : "bg-white text-slate-600 border-slate-200"
          }`}
        >
          همه
        </Link>

        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/admin/products?category=${encodeURIComponent(cat.name)}${search ? `&q=${encodeURIComponent(search)}` : ""}`}
            className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap border-2 ${
              categoryFilter === cat.name
                ? "bg-slate-800 text-white border-slate-800"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {products.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            هیچ محصولی یافت نشد.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {products.map((product) => (
              <div
                key={product.id}
                className={`flex items-center justify-between p-4 hover:bg-slate-50 transition-colors ${
                  !product.isActive
                    ? "opacity-60 bg-slate-50"
                    : ""
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-12 h-12 bg-white rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden border border-slate-200">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Apple size={20} className="text-green-500" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-bold text-slate-800 text-sm truncate">
                      {product.name}
                    </h3>

                    <p className="text-[10px] text-slate-500">
                      {product.category}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
                  <div className="text-left hidden md:block">
                    <span className="font-bold text-slate-700 text-xs">
                      {product.price.toLocaleString("fa-IR")} ت
                    </span>
                  </div>

                  <ProductToggle
                    productId={product.id}
                    initialStatus={product.isActive}
                  />

                  {isAdmin && (
                    <>
                      <Link
                        href={`/admin/products/${product.id}/qr`}
                        title="چاپ QR محصول"
                        aria-label={`چاپ QR محصول ${product.name}`}
                        className="bg-green-50 text-green-700 p-2 rounded-lg hover:bg-green-100 transition-colors"
                      >
                        <QrCode size={16} />
                      </Link>

                      <Link
                        href={`/admin/products/${product.id}/edit`}
                        title="ویرایش محصول"
                        aria-label={`ویرایش محصول ${product.name}`}
                        className="bg-blue-50 text-blue-600 p-2 rounded-lg hover:bg-blue-100 transition-colors"
                      >
                        <Edit size={16} />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isAdmin && (
        <Link
          href="/admin/products/new"
          className="fixed bottom-24 right-6 md:bottom-10 md:right-10 bg-pink-600 text-white px-6 py-4 rounded-full font-bold shadow-xl flex items-center gap-2 z-40"
        >
          <Plus size={24} />
          محصول جدید
        </Link>
      )}
    </div>
  );
}
