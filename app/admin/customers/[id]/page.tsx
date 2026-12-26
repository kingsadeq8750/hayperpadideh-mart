import { prisma } from "../../../../lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "../../../../auth";
import {
  ArrowRight,
  User,
  Mail,
  MapPin,
  Phone,
  Package,
  Tag,
} from "lucide-react";
import CustomerEditForm from "../../../components/CustomerEditForm";

export default async function CustomerProfile({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // 1. بررسی نشست
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  // 2. بررسی مجدد نقش از دیتابیس
  const currentUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (currentUser?.role !== "ADMIN") {
    redirect("/admin/orders");
  }

  const { id } = await params;

  // 3. دریافت اطلاعات مشتری
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      tags: true,
      adminNotes: true,
      orders: {
        orderBy: {
          createdAt: "desc",
        },
        select: {
          id: true,
          phone: true,
          address: true,
          total: true,
          status: true,
          items: true,
          createdAt: true,
        },
      },
    },
  });

  if (!user) notFound();

  const totalSpent = user.orders
    .filter((order) => order.status.includes("پرداخت شده"))
    .reduce((sum, order) => sum + order.total, 0);

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-20" dir="rtl">
      <div className="flex items-center gap-4 mb-8">
        <Link
          href="/admin/customers"
          className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors"
        >
          <ArrowRight size={20} />
        </Link>

        <h1 className="text-2xl font-black text-slate-800">
          پروفایل مشتری
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <div className="flex flex-col items-center text-center mb-6">
              <div className="bg-blue-50 text-blue-600 p-5 rounded-full mb-4">
                <User size={40} />
              </div>

              <h2 className="text-xl font-bold text-slate-800">
                {user.name || "بدون نام"}
              </h2>

              <span className="text-sm text-slate-500 mt-1">
                {user.role === "ADMIN" ? "مدیر سایت" : "مشتری"}
              </span>

              {user.tags && (
                <div className="flex flex-wrap justify-center gap-1 mt-3">
                  {user.tags.split(",").map((tag, idx) => (
                    <span
                      key={idx}
                      className="bg-blue-100 text-blue-700 text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1"
                    >
                      <Tag size={10} />
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-3 text-slate-600">
                <Mail size={18} className="text-slate-400" />
                <span className="text-sm dir-ltr">
                  {user.email}
                </span>
              </div>

              <div className="flex items-center gap-3 text-slate-600">
                <Package size={18} className="text-slate-400" />
                <span className="text-sm">
                  مجموع خرید:
                  <span className="font-bold text-green-600">
                    {" "}
                    {totalSpent.toLocaleString("fa-IR")} تومان
                  </span>
                </span>
              </div>
            </div>
          </div>

          <CustomerEditForm
            userId={user.id}
            initialTags={user.tags || ""}
            initialNotes={user.adminNotes || ""}
          />
        </div>

        <div className="md:col-span-2">
          <h3 className="text-lg font-bold text-slate-800 mb-4">
            تاریخچه سفارشات ({user.orders.length})
          </h3>

          {user.orders.length === 0 ? (
            <div className="bg-white p-8 text-center rounded-2xl border border-slate-100 text-slate-500">
              این مشتری هنوز سفارشی ثبت نکرده است.
            </div>
          ) : (
            <div className="space-y-4">
              {user.orders.map((order) => {
                const items = Array.isArray(order.items)
                  ? order.items
                  : [];

                return (
                  <div
                    key={order.id}
                    className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100"
                  >
                    <div className="flex justify-between items-center mb-3 pb-3 border-b border-slate-100">
                      <span className="text-xs text-slate-400 font-bold">
                        {new Date(order.createdAt).toLocaleDateString(
                          "fa-IR"
                        )}{" "}
                        - کد: {order.id}
                      </span>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          order.status.includes("پرداخت شده")
                            ? "bg-green-100 text-green-700"
                            : order.status.includes("ارسال")
                              ? "bg-blue-100 text-blue-700"
                              : "bg-orange-100 text-orange-700"
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>

                    <div className="flex flex-col gap-2 mb-4 text-sm text-slate-600">
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-slate-400" />
                        {order.phone}
                      </div>

                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-slate-400" />
                        {order.address}
                      </div>
                    </div>

                    <div className="flex justify-between items-center border-t border-slate-50 pt-3">
                      <span className="text-sm font-bold text-slate-700">
                        {items
                          .map((item: any) =>
                            item?.name
                              ? `${item.name} (${item.quantity ?? 0})`
                              : ""
                          )
                          .filter(Boolean)
                          .join("، ")}
                      </span>

                      <span className="font-black text-slate-800">
                        {order.total.toLocaleString("fa-IR")}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          تومان
                        </span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}