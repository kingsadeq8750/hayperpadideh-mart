"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ShoppingBag, Package, Home, BarChart3, Users } from "lucide-react";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export default function AdminBottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const [newOrdersCount, setNewOrdersCount] = useState(0);

  // دریافت تعداد سفارشات جدید هر ۱۰ ثانیه
  useEffect(() => {
    const fetchNewCount = async () => {
      try {
        const res = await fetch("/api/orders/new-count");
        const data = await res.json();
        setNewOrdersCount(data.count);
      } catch (e) {}
    };
    fetchNewCount();
    const interval = setInterval(fetchNewCount, 10000);
    return () => clearInterval(interval);
  }, []);

  const navItems = isAdmin 
    ? [
        { name: "داشبورد", href: "/admin", icon: LayoutDashboard },
        { name: "گزارش", href: "/admin/reports", icon: BarChart3 },
        { name: "محصولات", href: "/admin/products", icon: Package },
        { name: "سفارشات", href: "/admin/orders", icon: ShoppingBag, badge: newOrdersCount },
        { name: "مشتریان", href: "/admin/customers", icon: Users },
      ]
    : [
        { name: "محصولات", href: "/admin/products", icon: Package },
        { name: "سفارشات", href: "/admin/orders", icon: ShoppingBag, badge: newOrdersCount },
        { name: "سایت", href: "/", icon: Home },
      ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-slate-900 text-white shadow-[0_-5px_20px_rgba(0,0,0,0.1)] md:hidden z-50 rounded-t-2xl">
      <div className="flex justify-around items-center h-16 px-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
          return (
            <Link key={item.name} href={item.href} className="relative flex flex-col items-center justify-center w-full h-full space-y-1">
              <div className={`relative p-1.5 rounded-xl transition-all duration-300 ${isActive ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"}`}>
                <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                {item.badge ? (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-sm ring-2 ring-slate-900">
                    {item.badge}
                  </span>
                ) : null}
              </div>
              <span className={`text-[9px] font-bold ${isActive ? "text-white" : "text-slate-400"}`}>{item.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}