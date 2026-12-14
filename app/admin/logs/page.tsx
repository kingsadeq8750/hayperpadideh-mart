
import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import {
  ArrowRight,
  History,
  User as UserIcon,
} from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function AdminLogsPage() {
  const session = await auth();

  if (!session?.user) redirect("/login");

  if (session.user.role !== "ADMIN") {
    redirect("/admin/orders");
  }

  const logs = await prisma.adminLog.findMany({
    select: {
      id: true,
      action: true,
      details: true,
      createdAt: true,
      user: {
        select: {
          name: true,
          email: true,
          role: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 100,
  });

  return (
    <main
      className="max-w-4xl mx-auto p-4 md:p-8 mb-24"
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
            تاریخچه فعالیت‌ها
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            گزارش اقدامات مدیران و کارمندان
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-700">
            <History size={20} />
            <span className="font-bold">
              آخرین فعالیت‌ها
            </span>
          </div>

          <span className="text-xs text-slate-500">
            {logs.length.toLocaleString("fa-IR")} فعالیت
          </span>
        </div>

        {logs.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            هنوز فعالیتی ثبت نشده است.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map((log) => (
              <div
                key={log.id}
                className="p-4 hover:bg-slate-50 transition-colors flex gap-3"
              >
                <div className="bg-slate-100 p-3 rounded-full text-slate-500 h-fit">
                  <History size={20} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap justify-between items-start gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-slate-800">
                        {log.action}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500">
                        <UserIcon size={13} />
                        <span>
                          {log.user.name || log.user.email || "کاربر بدون نام"}
                        </span>

                        <span className="bg-blue-50 text-blue-600 px-2 py-1 rounded-full">
                          {log.user.role === "ADMIN" ? "مدیر" : "کارمند"}
                        </span>
                      </div>
                    </div>

                    <time className="text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("fa-IR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </time>
                  </div>

                  {log.details && (
                    <p className="text-xs leading-7 text-slate-600 bg-slate-50 p-3 rounded-xl mt-3 border border-slate-100 break-words">
                      {log.details}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}