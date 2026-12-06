import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import Image from "next/image";
import ProductToggle from "../../components/ProductToggle";
import { ArrowRight, Plus, Package, Apple, ShoppingBasket } from "lucide-react";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      
      {/* هدر */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <h1 className="text-2xl font-black text-slate-800">لیست محصولات</h1>
      </div>

      {/* لیست محصولات */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {products.length === 0 ? (
          <div className="p-10 text-center text-slate-500">هیچ محصولی یافت نشد.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {products.map((product) => (
              <div key={product.id} className={`flex items-center justify-between p-4 hover:bg-slate-50 transition-colors ${!product.isActive ? 'opacity-60' : ''}`}>
                
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-slate-50 rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden border border-slate-100">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                    ) : product.category === "میوه" ? (
                      <Apple size={24} className="text-green-500" />
                    ) : (
                      <ShoppingBasket size={24} className="text-blue-500" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm md:text-base">{product.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{product.category}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-left hidden md:block">
                    <span className="block text-xs text-slate-400 mb-1">قیمت</span>
                    <span className="font-bold text-slate-700 text-sm">{product.price.toLocaleString("fa-IR")}</span>
                  </div>
                  <div className="text-left hidden md:block">
                    <span className="block text-xs text-slate-400 mb-1">موجودی</span>
                    <span className="font-bold text-slate-700 text-sm">{product.stock} عدد</span>
                  </div>
                  
                  {/* کلید تغییر وضعیت */}
                  <div className="flex flex-col items-center gap-1">
                    <ProductToggle productId={product.id} initialStatus={product.isActive} />
                    <span className={`text-[9px] font-bold ${product.isActive ? 'text-blue-600' : 'text-slate-400'}`}>
                      {product.isActive ? "موجود" : "ناموجود"}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* دکمه شناور صورتی (مثل عکس) */}
      <Link 
        href="/admin/products/new" 
        className="fixed bottom-24 right-6 md:bottom-10 md:right-10 bg-pink-600 text-white px-6 py-4 rounded-full font-bold shadow-xl shadow-pink-300 flex items-center gap-2 hover:bg-pink-700 hover:scale-105 transition-all z-40"
      >
        <Plus size={24} />
        محصول جدید
      </Link>

    </div>
  );
}
