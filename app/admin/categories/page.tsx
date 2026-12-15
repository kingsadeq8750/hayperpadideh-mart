
import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import {
  ArrowRight,
  Tag,
  CornerDownLeft,
  Layers3,
} from "lucide-react";
import AddCategoryForm from "../../components/AddCategoryForm";

type CategoryNode = {
  id: number;
  name: string;
  parentId: number | null;
  children: CategoryNode[];
};

// نمایش بازگشتی دسته‌ها در تمام سطوح
function CategoryTree({
  categories,
  level = 0,
}: {
  categories: CategoryNode[];
  level?: number;
}) {
  if (categories.length === 0) return null;

  return (
    <div className="space-y-2">
      {categories.map((category) => (
        <div key={category.id}>
          <div
            className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
              level === 0
                ? "bg-emerald-50 border-emerald-100"
                : "bg-white border-slate-100"
            }`}
            style={{ marginRight: `${level * 18}px` }}
          >
            {level === 0 ? (
              <Tag size={17} className="text-emerald-700 shrink-0" />
            ) : (
              <CornerDownLeft
                size={16}
                className="text-slate-400 shrink-0"
              />
            )}

            <div className="min-w-0 flex-1">
              <p
                className={`text-sm ${
                  level === 0
                    ? "font-black text-slate-800"
                    : "font-medium text-slate-600"
                }`}
              >
                {category.name}
              </p>

              <p className="text-[10px] text-slate-400 mt-1">
                شناسه: {category.id}
              </p>
            </div>

            {category.children.length > 0 && (
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-1 rounded-lg">
                {category.children.length} زیرمجموعه
              </span>
            )}
          </div>

          {category.children.length > 0 && (
            <div className="mt-2 space-y-2">
              <CategoryTree
                categories={category.children}
                level={level + 1}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default async function AdminCategoriesPage() {
  const rows = await prisma.category.findMany({
    select: {
      id: true,
      name: true,
      parentId: true,
    },
    orderBy: {
      id: "asc",
    },
  });

  // ساخت درخت دسته‌بندی از اطلاعات دیتابیس
  const categoryMap = new Map<number, CategoryNode>();

  rows.forEach((category) => {
    categoryMap.set(category.id, {
      ...category,
      children: [],
    });
  });

  const rootCategories: CategoryNode[] = [];

  rows.forEach((category) => {
    const node = categoryMap.get(category.id)!;

    if (
      category.parentId !== null &&
      categoryMap.has(category.parentId)
    ) {
      categoryMap.get(category.parentId)!.children.push(node);
    } else {
      rootCategories.push(node);
    }
  });

  const mainCount = rootCategories.length;
  const totalCount = rows.length;
  const subCount = totalCount - mainCount;

  return (
    <div
      className="max-w-5xl mx-auto p-4 md:p-8 mb-20"
      dir="rtl"
    >
      {/* سربرگ */}
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/admin/products"
          className="bg-slate-100 p-2.5 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors"
        >
          <ArrowRight size={20} />
        </Link>

        <div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800">
            مدیریت دسته‌بندی‌ها
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            مدیریت ساختار درختی دسته‌ها و زیردسته‌های فروشگاه
          </p>
        </div>
      </div>

      {/* آمار دسته‌ها */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-slate-500 mb-2">
            کل دسته‌بندی‌ها
          </p>
          <p className="text-2xl font-black text-slate-800">
            {totalCount}
          </p>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
          <p className="text-xs text-slate-500 mb-2">
            دسته‌های اصلی
          </p>
          <p className="text-2xl font-black text-emerald-700">
            {mainCount}
          </p>
        </div>

        <div className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm col-span-2 md:col-span-1">
          <p className="text-xs text-slate-500 mb-2">
            زیردسته‌ها
          </p>
          <p className="text-2xl font-black text-amber-600">
            {subCount}
          </p>
        </div>
      </div>

      {/* فرم و ساختار درختی */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <div className="md:col-span-1">
          <AddCategoryForm categories={rootCategories} />
        </div>

        <div className="md:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 md:p-6">

            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2">
                <Layers3
                  size={20}
                  className="text-emerald-700"
                />
                <h2 className="font-black text-slate-800">
                  ساختار درختی دسته‌ها
                </h2>
              </div>

              <span className="text-xs text-slate-400">
                {totalCount} دسته
              </span>
            </div>

            {rootCategories.length === 0 ? (
              <div className="text-center py-10">
                <Tag
                  size={35}
                  className="mx-auto text-slate-300 mb-3"
                />
                <p className="text-sm text-slate-500">
                  هنوز دسته‌بندی‌ای ثبت نشده است.
                </p>
              </div>
            ) : (
              <CategoryTree categories={rootCategories} />
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
