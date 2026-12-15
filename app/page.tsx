import Image from "next/image";
import { prisma } from "../lib/prisma";
import SearchBar from "./components/SearchBar";
import Link from "next/link";
import { Apple, Beef, ShoppingBasket, Sparkles, ChevronLeft, Leaf, GlassWater, Droplets, CupSoda, Drumstick, Fish, SlidersHorizontal } from "lucide-react";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; sort?: string; available?: string }>;
}) {
  const params = await searchParams;
  const search = params.q || "";
  const category = params.category || "";
  const sort = params.sort || "newest"; // جدیدترین (پیش‌فرض)
  const onlyAvailable = params.available === "true";

  // ساخت شرط‌های دیتابیس
  const whereClause: any = {};
  if (search) whereClause.name = { contains: search };
  if (category) whereClause.category = category;
  if (onlyAvailable) whereClause.stock = { gt: 0 };

  // مرتب‌سازی
  let orderBy: any = { createdAt: "desc" };
  if (sort === "price-asc") orderBy = { price: "asc" };
  if (sort === "price-desc") orderBy = { price: "desc" };

  const products = await prisma.product.findMany({
    where: whereClause,
    orderBy: orderBy,
  });

  const categories = [
    { label: "همه", value: "" },
    { label: "میوه", value: "میوه" },
    { label: "گوشت", value: "گوشت" },
    { label: "سبزیجات", value: "سبزیجات" },
    { label: "ترشیجات", value: "ترشیجات" },
    { label: "عسل", value: "عسل" },
    { label: "آبمیوه", value: "آبمیوه" },
    { label: "سبزی", value: "سبزی" },
  ];

  // تابعی برای ساخت لینک‌ها با حفظ فیلترهای فعلی
  const buildUrl = (newParams: Record<string, string | null>) => {
    const p = new URLSearchParams();
    if (search) p.set("q", search);
    if (category) p.set("category", category);
    if (sort !== "newest") p.set("sort", sort);
    if (onlyAvailable) p.set("available", "true");

    Object.entries(newParams).forEach(([key, value]) => {
      if (value === null) p.delete(key);
      else p.set(key, value);
    });
    const str = p.toString();
    return str ? `/?${str}` : "/";
  };

  const getCategoryIcon = (cat: string, name: string) => {
    if (cat === "میوه") return <Apple size={56} className="text-emerald-500 drop-shadow-md" strokeWidth={1.5} />;
    if (cat === "گوشت") {
      if (name.includes("مرغ")) return <Drumstick size={56} className="text-orange-500 drop-shadow-md" strokeWidth={1.5} />;
      if (name.includes("ماهی")) return <Fish size={56} className="text-blue-500 drop-shadow-md" strokeWidth={1.5} />;
      return <Beef size={56} className="text-rose-500 drop-shadow-md" strokeWidth={1.5} />;
    }
    if (cat === "سبزیجات" || cat === "سبزی") return <Leaf size={56} className="text-green-500 drop-shadow-md" strokeWidth={1.5} />;
    if (cat === "ترشیجات") return <GlassWater size={56} className="text-amber-500 drop-shadow-md" strokeWidth={1.5} />;
    if (cat === "عسل") return <Droplets size={56} className="text-yellow-500 drop-shadow-md" strokeWidth={1.5} />;
    if (cat === "آبمیوه") return <CupSoda size={56} className="text-orange-500 drop-shadow-md" strokeWidth={1.5} />;
    return <ShoppingBasket size={56} className="text-indigo-500 drop-shadow-md" strokeWidth={1.5} />;
  };

  const getCategoryBg = (cat: string, name: string) => {
    if (cat === "میوه") return "bg-gradient-to-br from-green-50 to-emerald-100/50";
    if (cat === "گوشت") {
      if (name.includes("مرغ")) return "bg-gradient-to-br from-orange-50 to-amber-100/50";
      if (name.includes("ماهی")) return "bg-gradient-to-br from-blue-50 to-cyan-100/50";
      return "bg-gradient-to-br from-red-50 to-rose-100/50";
    }
    if (cat === "سبزیجات" || cat === "سبزی") return "bg-gradient-to-br from-green-50 to-lime-100/50";
    if (cat === "ترشیجات") return "bg-gradient-to-br from-amber-50 to-orange-100/50";
    if (cat === "عسل") return "bg-gradient-to-br from-yellow-50 to-amber-100/50";
    if (cat === "آبمیوه") return "bg-gradient-to-br from-orange-50 to-orange-100/50";
    return "bg-gradient-to-br from-blue-50 to-indigo-100/50";
  };

  return (
    <main className="min-h-screen bg-slate-50 pb-20" dir="rtl">
      <div className="max-w-6xl mx-auto px-4 pt-6">
        
        <div className="bg-gradient-to-l from-blue-600 to-indigo-700 rounded-2xl p-6 md:p-8 text-white mb-8 shadow-lg shadow-blue-200 relative overflow-hidden">
          <div className="relative z-10 md:w-2/3">
            <span className="inline-flex items-center gap-1 bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium mb-3">
              <Sparkles size={14} /> تازه‌ترین‌ها با بهترین قیمت
            </span>
            <h1 className="text-2xl md:text-4xl font-extrabold mb-2 leading-tight">
              خرید آسان میوه و مایحتاج<br/>با ارسال سریع
            </h1>
            <p className="text-blue-100 text-sm md:text-base mb-4">هایپر پدیده، همراه سفره‌های شما</p>
          </div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute top-0 left-20 w-20 h-20 bg-blue-400/30 rounded-full blur-xl"></div>
        </div>

        <div className="mb-8">
          <SearchBar />
          
          {/* دسته‌بندی‌ها */}
          <div className="flex justify-start md:justify-center gap-3 mb-4 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map((cat) => {
              const isActive = category === cat.value;
              return (
                <Link key={cat.label} href={buildUrl({ category: cat.value || null })}
                  className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 border-2 whitespace-nowrap ${
                    isActive ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-200" : "bg-white text-slate-600 border-transparent hover:border-blue-100 hover:bg-blue-50"
                  }`}>{cat.label}</Link>
              );
            })}
          </div>

          {/* نوار فیلترها و مرتب‌سازی */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
              <span className="text-xs font-bold text-slate-500 flex items-center gap-1 ml-2">
                <SlidersHorizontal size={14} /> مرتب‌سازی:
              </span>
              <Link href={buildUrl({ sort: "newest" })} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${sort === "newest" ? "bg-slate-800 text-white" : "bg-slate-50 text-slate-600"}`}>جدیدترین</Link>
              <Link href={buildUrl({ sort: "price-asc" })} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${sort === "price-asc" ? "bg-slate-800 text-white" : "bg-slate-50 text-slate-600"}`}>ارزان‌ترین</Link>
              <Link href={buildUrl({ sort: "price-desc" })} className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${sort === "price-desc" ? "bg-slate-800 text-white" : "bg-slate-50 text-slate-600"}`}>گران‌ترین</Link>
            </div>

            <div className="flex items-center gap-2">
              <Link href={buildUrl({ available: onlyAvailable ? null : "true" })} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border ${onlyAvailable ? "bg-green-50 text-green-700 border-green-200" : "bg-white text-slate-600 border-slate-200"}`}>
                <div className={`w-3 h-3 rounded-full ${onlyAvailable ? "bg-green-500" : "bg-slate-300"}`}></div>
                فقط کالاهای موجود
              </Link>
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center mb-4 px-1">
          <h2 className="text-lg font-bold text-slate-800">
            {search ? `نتایج جستجو برای: ${search}` : category ? `دسته‌بندی: ${category}` : "همه محصولات"}
            <span className="text-sm font-normal text-slate-400 mr-2">({products.length} کالا)</span>
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {products.length === 0 ? (
            <div className="col-span-full text-center py-16 text-slate-500 bg-white rounded-2xl border border-slate-100">
              <ShoppingBasket size={56} className="mx-auto mb-4 text-slate-300" />
              <p className="text-lg font-bold text-slate-700">محصولی یافت نشد!</p>
              <p className="text-sm mt-2">فیلترها را تغییر دهید یا عبارت دیگری جستجو کنید.</p>
            </div>
          ) : (
            products.map((product) => {
              const isOutOfStock = !product.isActive || product.stock <= 0;
              
              return (
              <Link href={`/products/${product.id}`} key={product.id} className="bg-white rounded-2xl border border-slate-100 p-3 flex flex-col group hover:shadow-xl hover:shadow-slate-200/50 hover:-translate-y-1 transition-all duration-300 relative">
                
                {isOutOfStock && (
                  <div className="absolute inset-0 bg-white/60 backdrop-blur-[2px] z-20 rounded-2xl flex items-center justify-center">
                    <span className="bg-red-500 text-white font-bold px-4 py-2 rounded-lg shadow-lg transform -rotate-12 border-2 border-white">
                      ناموجود
                    </span>
                  </div>
                )}

                <div className={`h-36 md:h-48 rounded-xl flex items-center justify-center relative mb-3 overflow-hidden ${!product.image ? getCategoryBg(product.category, product.name) : 'bg-slate-100'}`}>
                  
                  {product.image ? (
  <Image
    src={product.image}
    alt={product.name}
    fill
    unoptimized
    sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
    className="object-cover group-hover:scale-110 transition-transform duration-500"
  />
) : (
  getCategoryIcon(product.category, product.name)
)}
                  
                  <span className="absolute top-2 right-2 text-[10px] font-bold bg-white/90 backdrop-blur-md text-slate-700 px-2.5 py-1 rounded-full shadow-sm z-10">{product.category || "سایر"}</span>
                </div>
                <div className="flex-grow flex flex-col px-1">
                  <h3 className="text-sm md:text-base font-bold text-slate-800 mb-1 line-clamp-1 group-hover:text-blue-600 transition-colors">{product.name}</h3>
                  <p className="text-[11px] md:text-xs text-slate-500 mb-3 line-clamp-2 flex-grow leading-relaxed">{product.description}</p>
                  <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100">
                    <span className="text-sm md:text-lg font-black text-slate-800">{product.price.toLocaleString("fa-IR")} <span className="text-[10px] font-medium text-slate-500">تومان</span></span>
                    <div className="bg-blue-50 text-blue-600 p-1.5 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors"><ChevronLeft size={16} /></div>
                  </div>
                </div>
              </Link>
            )})
          )}
        </div>
      </div>
    </main>
  );
}