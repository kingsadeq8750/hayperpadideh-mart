export const dynamic = 'force-dynamic';

import { prisma } from "../lib/prisma";
import AddToCartButton from "./components/AddToCartButton";

export default async function Home() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="min-h-screen bg-gray-50 p-4 md:p-8" dir="rtl">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">فروشگاه هایپر پدیده</h1>
          <p className="text-gray-500">تازه‌ترین میوه‌ها و گوشت‌ها با بهترین کیفیت</p>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <div key={product.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow">
              <div className="h-48 bg-gray-200 flex items-center justify-center text-gray-400">
                <span className="text-sm">تصویر محصول</span>
              </div>
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h2 className="text-lg font-semibold text-gray-800">{product.name}</h2>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
                    {product.category}
                  </span>
                </div>
                <p className="text-sm text-gray-500 mb-4 h-10 overflow-hidden">
                  {product.description}
                </p>
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-lg font-bold text-gray-900">
                    {product.price.toLocaleString("fa-IR")} تومان
                  </span>
                  <span className="text-xs text-gray-400">
                    موجودی: {product.stock}
                  </span>
                </div>
                <AddToCartButton product={product} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
