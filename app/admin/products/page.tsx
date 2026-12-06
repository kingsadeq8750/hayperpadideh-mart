import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import ProductToggle from "../../components/ProductToggle";
import { ArrowRight, Plus, Apple, ShoppingBasket, Search, Edit, Tag } from "lucide-react";

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<{ q?: string, category?: string }> }) {
  const params = await searchParams;
  const search = params.q || "";
  const categoryFilter = params.category || "";

  const whereClause: any = {};
  if (search) whereClause.name = { contains: search };
  if (categoryFilter) whereClause.category = categoryFilter;

  const products = await prisma.product.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
  });

  const categories = await prisma.category.findMany();

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
            <ArrowRight size={20} />
          </Link>
          <h1 className="text-2xl font-black text-slate-800">محصولات</h1>
        </div>
        <Link href="/admin/categories" className="bg-slate-800 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-900 transition-colors flex items-center gap-2 shadow-sm">
          <Tag size={16} /> مدیریت دسته‌ها
        </Link>
      </div>

      {/* نوار جستجو */}
      <form className="mb-6 relative max-w-md">
        <input 
          type="text" name="q" defaultValue={search} placeholder="جستجوی محصول..."
          className="w-full bg-white border border-slate-200 rounded-xl py-3 pr-10 pl-4 text-sm focus:outline-none focus:border-blue-500 shadow-sm"
        />
        <Search className="absolute right-3 top-3.5 text-slate-400" size={18} />
        <button type="submit" className="hidden">جستجو</button>
      </form>

      {/* فیلتر دسته‌بندی */}
      <div className="flex overflow-x-auto gap-2 mb-6 pb-2 scrollbar-hide">
        <Link href={`/admin/products${search ? `?q=${search}` : ''}`}
          className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${categoryFilter === "" ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>
          همه
        </Link>
        {categories.map((cat) => (
          <Link key={cat.id} href={`/admin/products?category=${cat.name}${search ? `&q=${search}` : ''}`}
            className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors border-2 ${categoryFilter === cat.name ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}>
            {cat.name}
          </Link>
        ))}
      </div>

      {/* لیست محصولات */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {products.length === 0 ? (
          <div className="p-10 text-center text-slate-500">هیچ محصولی یافت نشد.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {products.map((product) => (
              <div key={product.id} className={`flex items-center justify-between p-4 hover:bg-slate-50 transition-colors ${!product.isActive ? 'opacity-60 bg-slate-50' : ''}`}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white rounded-xl flex-shrink-0 flex items-center justify-center overflow-hidden border border-slate-200">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                    ) : product.category === "میوه" ? (
                      <Apple size={20} className="text-green-500" />
                    ) : (
                      <ShoppingBasket size={20} className="text-blue-500" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">{product.name}</h3>
                    <p className="text-[10px] text-slate-500">{product.category}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-left hidden md:block">
                    <span className="font-bold text-slate-700 text-xs">{product.price.toLocaleString("fa-IR")} ت</span>
                  </div>
                  
                  <ProductToggle productId={product.id} initialStatus={product.isActive} />

                  <Link href={`/admin/products/${product.id}/edit`} className="bg-blue-50 text-blue-600 p-2 rounded-lg hover:bg-blue-100 transition-colors">
                    <Edit size={16} />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Link href="/admin/products/new" className="fixed bottom-24 right-6 md:bottom-10 md:right-10 bg-pink-600 text-white px-6 py-4 rounded-full font-bold shadow-xl shadow-pink-300 flex items-center gap-2 hover:bg-pink-700 hover:scale-105 transition-all z-40">
        <Plus size={24} /> محصول جدید
      </Link>

    </div>
  );
}
