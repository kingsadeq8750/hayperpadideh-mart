import { prisma } from "../../../lib/prisma";
import Link from "next/link";
import RoleSelector from "../../components/RoleSelector";
import { ArrowRight, User, Shield, Mail } from "lucide-react";
import { auth } from "../../../auth";
import { redirect } from "next/navigation";

export default async function AdminUsersPage() {
  const session = await auth();
  // فقط ادمین اصلی اجازه دیدن این صفحه را دارد
  if (session?.user?.role !== "ADMIN") redirect("/admin/orders");

  const users = await prisma.user.findMany({
    orderBy: { id: "desc" },
  });

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 mb-24" dir="rtl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin" className="bg-slate-100 p-2 rounded-xl text-slate-600 hover:bg-slate-200 transition-colors">
          <ArrowRight size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-800">مدیریت کاربران و کارمندان</h1>
          <p className="text-sm text-slate-500">تعیین سطح دسترسی افراد ثبت‌نام شده</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="divide-y divide-slate-100">
          {users.map((user) => (
            <div key={user.id} className="flex flex-col md:flex-row justify-between items-start md:items-center p-4 hover:bg-slate-50 transition-colors gap-4">
              
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full ${
                  user.role === "ADMIN" ? "bg-yellow-50 text-yellow-600" : 
                  user.role === "STAFF" ? "bg-blue-50 text-blue-600" : 
                  "bg-slate-100 text-slate-600"
                }`}>
                  {user.role === "ADMIN" ? <Shield size={24} /> : <User size={24} />}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    {user.name || "کاربر بدون نام"}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                    <span className="flex items-center gap-1"><Mail size={12} /> {user.email}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto bg-slate-50 md:bg-transparent p-2 md:p-0 rounded-lg justify-between md:justify-end">
                <span className="text-xs text-slate-400 font-bold">سطح دسترسی:</span>
                <RoleSelector userId={user.id} currentRole={user.role} />
              </div>

            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
