import { prisma } from "../lib/prisma";
import AddToCartButton from "./components/AddToCartButton";
import { Apple, Beef, ShoppingBasket } from "lucide-react";

export default async function Home() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8" dir="rtl">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6 text-center md:text-right">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">فروشگاه هایپر پدیده</h1>
          <p className="text-sm md:text-base text-gray-500">تازه‌ترین میوه‌ها و گوشت‌ها با بهترین کیفیت</p>
        </header>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
          {products.map((product) => (
            <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow flex flex-col">
              
              {/* بخش نمایش آیکون به جای عکس */}
              <div className="h-32 md:h-48 bg-gray-50 flex items-center justify-center relative">
                {product.category === "میوه" ? (
                  <Apple size={48} className="text-green-500 opacity-80" />
                ) : product.category === "گوشت" ? (
                  <Beef size={48} className="text-red-500 opacity-80" />
                ) : (
                  <ShoppingBasket size={48} className="text-blue-500 opacity-80" />
                )}
                
                <span className="absolute top-2 right-2 text-[10px] md:text-xs bg-white/90 backdrop-blur-sm text-gray-700 px-2 py-0.5 rounded-full shadow-sm z-10">
                  {product.category}
                </span>
              </div>
              
              <div className="p-3 md:p-4 flex-grow flex flex-col">
                <h2 className="text-sm md:text-lg font-bold text-gray-800 mb-1 line-clamp-1">{product.name}</h2>
                <p className="text-[11px] md:text-sm text-gray-500 mb-3 line-clamp-2 flex-grow">
                  {product.description}
                </p>
                
                <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-50">
                  <span className="text-sm md:text-base font-extrabold text-gray-900">
                    {product.price.toLocaleString("fa-IR")} <span className="text-[10px] font-normal text-gray-500">تومان</span>
                  </span>
                </div>
                <div className="mt-2">
                   <AddToCartButton product={product} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
