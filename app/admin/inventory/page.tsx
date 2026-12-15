
import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import {
  ArrowRight,
  ArrowDownRight,
  ArrowUpRight,
  AlertTriangle,
} from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";
import InventoryRestockForm from "../../components/InventoryRestockForm";

export default async function AdminInventoryPage() {
  const session = await auth();

  if (!session?.user) redirect("/login");

  if (session.user.role !== "ADMIN") {
    redirect("/admin/orders");
  }

  const products = await prisma.product.findMany({
    orderBy: { name: "asc" },
  });

  const lowStockProducts = await prisma.product.findMany({
    where: {
      stock: { lte: 5 },
      isActive: true,
    },
    orderBy: { stock: "asc" },
  });

  const logs = await prisma.inventoryLog.findMany({
    include: { product: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div
      className="max-w-5xl mx-auto p-4 md:p-8 mb-24"
      dir="rtl"
    >
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin"
          className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors"
        >
          <ArrowRight size={20} />
        </Link>

        <div>
          <h1 className="text-2xl font-black text-slate-800">
            مدیریت انبار
          </h1>
          <p className="text-sm text-slate-500">
            تاریخچه ورود و خروج کالا
          </p>
        </div>
      </div>

      {/* هشدار محصولات بحرانی */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-5 mb-8">
        <h2 className="font-bold text-red-700 flex items-center gap-2 mb-4">
          <AlertTriangle size={20} />
          محصولات در آستانه اتمام موجودی
        </h2>

        {lowStockProducts.length === 0 ? (
          <p className="text-sm text-green-700 bg-green-50 p-4 rounded-xl">
            موجودی تمام محصولات فعال در وضعیت مناسبی قرار دارد.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="bg-white p-3 rounded-xl border border-red-100 flex justify-between items-center shadow-sm"
              >
                <span className="font-bold text-slate-700 text-sm">
                  {p.name}
                </span>

                <span
                  className={`px-3 py-1 rounded-lg text-xs font-black ${
                    p.stock === 0
                      ? "bg-red-500 text-white"
                      : "bg-orange-100 text-orange-700"
                  }`}
                >
                  {p.stock === 0 ? "ناموجود" : `${p.stock} عدد`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* فرم شارژ انبار */}
        <div className="md:col-span-1">
          <InventoryRestockForm products={products} />
        </div>

        {/* تاریخچه تغییرات موجودی */}
        <div className="md:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <h2 className="font-bold text-slate-800 mb-4">
            تاریخچه تغییرات موجودی
          </h2>

          <div className="space-y-3">
            {logs.length === 0 ? (
              <p className="text-center text-slate-500 py-6">
                هیچ تغییری در انبار ثبت نشده است.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="flex justify-between items-center p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg ${
                        log.changeAmount > 0
                          ? "bg-green-50 text-green-600"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {log.changeAmount > 0 ? (
                        <ArrowUpRight size={20} />
                      ) : (
                        <ArrowDownRight size={20} />
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">
                        {log.product.name}
                      </h3>

                      <span className="text-[10px] text-slate-400">
                        {log.note} -{" "}
                        {new Date(log.createdAt).toLocaleString("fa-IR")}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`font-black text-sm dir-ltr ${
                      log.changeAmount > 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {log.changeAmount > 0
                      ? `+${log.changeAmount}`
                      : log.changeAmount}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
