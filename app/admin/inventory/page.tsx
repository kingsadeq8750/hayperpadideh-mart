import { prisma } from "../../../lib/prisma";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Package, ArrowDownToLine, ArrowUpFromLine, AlertTriangle, History, ArrowRight } from "lucide-react";
import InventoryRestockForm from "../../components/InventoryRestockForm";

export const metadata = {
  title: "مدیریت انبار | هایپر پدیده",
};

export default async function AdminInventoryPage() {
  const session = await auth();

  if (!session?.user || !["ADMIN", "STAFF"].includes(session.user.role)) {
    redirect("/login");
  }

  const [products, logs] = await Promise.all([
    prisma.product.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        stock: true,
        isActive: true,
      },
    }),
    prisma.inventoryLog.findMany({
      take: 100,
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: { name: true },
        },
      },
    }),
  ]);

  const totalProducts = products.length;
  const totalStock = products.reduce((sum, product) => sum + product.stock, 0);
  const lowStock = products.filter(product => product.stock <= 5);
  const outOfStock = products.filter(product => product.stock === 0);

  return (
    <main className="max-w-7xl mx-auto p-4 md:p-8 space-y-6 pb-24" dir="rtl">
      <div className="flex items-center gap-3">
        <Link
          href="/admin"
          className="p-3 bg-white border rounded-xl text-slate-600"
        >
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800">مدیریت انبار</h1>
          <p className="text-sm text-slate-500 mt-1">
            کنترل موجودی و تاریخچه ورود و خروج کالا
          </p>
        </div>
      </div>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border rounded-2xl p-4">
          <Package className="text-blue-600 mb-2" />
          <p className="text-xs text-slate-500">تعداد محصولات</p>
          <p className="text-2xl font-black">{totalProducts}</p>
        </div>

        <div className="bg-white border rounded-2xl p-4">
          <ArrowDownToLine className="text-emerald-600 mb-2" />
          <p className="text-xs text-slate-500">مجموع موجودی</p>
          <p className="text-2xl font-black">{totalStock.toLocaleString("fa-IR")}</p>
        </div>

        <div className="bg-white border rounded-2xl p-4">
          <AlertTriangle className="text-amber-500 mb-2" />
          <p className="text-xs text-slate-500">موجودی کم (۵ یا کمتر)</p>
          <p className="text-2xl font-black">{lowStock.length}</p>
        </div>

        <div className="bg-white border rounded-2xl p-4">
          <Package className="text-red-600 mb-2" />
          <p className="text-xs text-slate-500">ناموجود</p>
          <p className="text-2xl font-black">{outOfStock.length}</p>
        </div>
      </section>

      {session.user.role === "ADMIN" && (
        <InventoryRestockForm products={products} />
      )}

      <section className="bg-white border rounded-2xl overflow-hidden">
        <div className="p-4 border-b">
          <h2 className="font-black text-lg">موجودی محصولات</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-3">محصول</th>
                <th className="p-3">موجودی</th>
                <th className="p-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {products.map(product => (
                <tr key={product.id} className="border-t">
                  <td className="p-3 font-bold">{product.name}</td>
                  <td className="p-3">{product.stock.toLocaleString("fa-IR")}</td>
                  <td className="p-3">
                    {product.stock === 0 ? (
                      <span className="text-red-600 font-bold">ناموجود</span>
                    ) : product.stock <= 5 ? (
                      <span className="text-amber-600 font-bold">موجودی کم</span>
                    ) : (
                      <span className="text-emerald-600 font-bold">موجود</span>
                    )}
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={3} className="p-6 text-center text-slate-500">
                    محصولی ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border rounded-2xl overflow-hidden">
        <div className="p-4 border-b flex items-center gap-2">
          <History className="text-slate-600" />
          <h2 className="font-black text-lg">تاریخچه ورود و خروج کالا</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="p-3">محصول</th>
                <th className="p-3">نوع عملیات</th>
                <th className="p-3">تعداد</th>
                <th className="p-3">توضیحات</th>
                <th className="p-3">تاریخ</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} className="border-t">
                  <td className="p-3 font-bold">{log.product.name}</td>
                  <td className="p-3">
                    {log.changeAmount > 0 ? (
                      <span className="text-emerald-600 font-bold">ورود کالا</span>
                    ) : (
                      <span className="text-red-600 font-bold">خروج کالا</span>
                    )}
                  </td>
                  <td className="p-3 font-bold">
                    {Math.abs(log.changeAmount).toLocaleString("fa-IR")}
                  </td>
                  <td className="p-3">{log.note || "-"}</td>
                  <td className="p-3 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString("fa-IR")}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    هنوز تراکنشی در انبار ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
