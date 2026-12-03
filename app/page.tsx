import { prisma } from "../lib/prisma";
import AddToCartButton from "./components/AddToCartButton";
import SearchBar from "./components/SearchBar";
import Link from "next/link";
import { Apple, Beef, ShoppingBasket } from "lucide-react";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const search = params.q || "";
  const category = params.category || "";

  const whereClause: any = {};
  if (search) whereClause.name = { contains: search };
  if (category) whereClause.category = category;

  const products = await prisma.product.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
  });

  const categories = [
    { label: "همه", value: "" },
    { label: "میوه", value: "میوه" },
    { label: "گوشت", value: "گوشت" },
  ];

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8" dir="rtl">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6 text-center">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-4">فروشگاه هایپر پدیده</h1>
          <SearchBar />
          
          <div className="flex justify-center gap-2 mb-6 overflow-x-auto pb-2">
            {categories.map((cat) => {
              const isActive = category === cat.value;
              const url = cat.value ? `/?category=${cat.value}` : "/";
              return (
                <Link
                  key={cat.label}
                  href={url}
                  className={`px-5 py-2 rounded-full text-sm font-semibold transition-colors border ${
                    isActive
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {cat.label}
                </Link>
              );
            })}
          </div>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
          {products.length === 0 ? (
            <div className="col-span-full text-center py-12 text-gray-500 bg-white rounded-xl shadow-sm border border-gray-100">
              <ShoppingBasket size={48} className="mx-auto mb-3 text-gray-300" />
              <p className="text-lg font-medium">محصولی یافت نشد!</p>
            </div>
          ) : (
            products.map((product) => (
              /* کارت محصول حالا به عنوان یک لینک عمل می‌کند */
              <Link 
                href={`/products/${product.id}`} 
                key={product.id} 
                className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col group"
              >
                <div className="h-32 md:h-48 bg-gray-50 flex items-center justify-center relative group-hover:bg-gray-100 transition-colors">
                  {product.category === "میوه" ? (
                    <Apple size={48} className="text-green-500 opacity-80 group-hover:scale-110 transition-transform" />
                  ) : product.category === "گوشت" ? (
                    <Beef size={48} className="text-red-500 opacity-80 group-hover:scale-110 transition-transform" />
                  ) : (
                    <ShoppingBasket size={48} className="text-blue-500 opacity-80 group-hover:scale-110 transition-transform" />
                  )}
                  <span className="absolute top-2 right-2 text-[10px] md:text-xs bg-white/90 backdrop-blur-sm text-gray-700 px-2 py-0.5 rounded-full shadow-sm z-10">
                    {product.category}
                  </span>
                </div>
                
                <div className="p-3 md:p-4 flex-grow flex flex-col">
                  <h2 className="text-sm md:text-lg font-bold text-gray-800 mb-1 line-clamp-1 group-hover:text-blue-600 transition-colors">{product.name}</h2>
                  <p className="text-[11px] md:text-sm text-gray-500 mb-3 line-clamp-2 flex-grow">
                    {product.description}
                  </p>
                  
                  <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-50">
                    <span className="text-sm md:text-base font-extrabold text-gray-900">
                      {product.price.toLocaleString("fa-IR")} <span className="text-[10px] font-normal text-gray-500">تومان</span>
                    </span>
                  </div>
                  {/* دکمه سبد خرید از اینجا حذف شد تا کاربر اول وارد صفحه جزئیات شود */}
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
