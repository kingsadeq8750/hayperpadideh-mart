"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingCart, User } from "lucide-react";
import { useSession } from "next-auth/react";
import { useCart } from "../context/CartContext";

export default function BottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { cart } = useCart();

  // اگر در صفحات ادمین هستیم، این منو را نشان نده
  if (pathname.startsWith("/admin")) return null;

  const cartItemsCount = cart.reduce((total, item) => total + item.quantity, 0);

  const navItems = [
    { name: "خانه", href: "/", icon: Home },
    { name: "سبد خرید", href: "/cart", icon: ShoppingCart, badge: cartItemsCount },
    { name: session ? "پروفایل" : "ورود", href: session ? "/profile" : "/login", icon: User },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-t border-slate-200 shadow-[0_-5px_20px_rgba(0,0,0,0.05)] md:hidden z-50 rounded-t-2xl">
      <div className="flex justify-around items-center h-16 px-2">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.name} href={item.href} className="relative flex flex-col items-center justify-center w-full h-full space-y-1">
              <div className={`relative p-1.5 rounded-xl transition-all duration-300 ${isActive ? "bg-blue-50 text-blue-600" : "text-slate-400 hover:text-slate-600"}`}>
                <item.icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-sm ring-2 ring-white">
                    {item.badge}
                  </span>
                ) : null}
              </div>
              <span className={`text-[10px] font-bold ${isActive ? "text-blue-600" : "text-slate-400"}`}>{item.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
