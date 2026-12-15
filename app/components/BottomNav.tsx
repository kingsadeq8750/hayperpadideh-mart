
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ShoppingCart, User, Globe } from "lucide-react";
import { useSession } from "next-auth/react";

import { useCart } from "../context/CartContext";
import { useLanguage } from "../context/LanguageContext";

export default function BottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { cart } = useCart();
  const { lang, toggleLang, t } = useLanguage();

  if (pathname.startsWith("/admin")) return null;

  const cartItemsCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <div
      className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-lg border-t border-slate-200 shadow-[0_-5px_20px_rgba(0,0,0,0.05)] md:hidden z-50 rounded-t-2xl"
    >
      <div className="flex justify-around items-center h-16 px-2">

        {/* تغییر زبان */}
        <button
          onClick={toggleLang}
          aria-label={t("language")}
          className="flex flex-col items-center justify-center w-full h-full space-y-1 text-slate-400 hover:text-blue-600"
        >
          <Globe size={22} />
          <span className="text-[10px] font-bold">
            {lang === "fa" ? "EN" : "FA"}
          </span>
        </button>

        {/* خانه */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
            pathname === "/" ? "text-blue-600" : "text-slate-400"
          }`}
        >
          <Home size={22} />
          <span className="text-[10px] font-bold">
            {t("home")}
          </span>
        </Link>

        {/* سبد خرید */}
        <Link
          href="/cart"
          className="relative flex flex-col items-center justify-center w-full h-full space-y-1 text-slate-400"
        >
          <div className="relative p-1.5">
            <ShoppingCart size={22} />

            {cartItemsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-sm ring-2 ring-white">
                {cartItemsCount}
              </span>
            )}
          </div>

          <span className="text-[10px] font-bold">
            {t("cart")}
          </span>
        </Link>

        {/* پروفایل و ورود */}
        <Link
          href={session ? "/profile" : "/login"}
          className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${
            pathname === "/profile" ? "text-blue-600" : "text-slate-400"
          }`}
        >
          <User size={22} />

          <span className="text-[10px] font-bold">
            {session ? t("profile") : t("login")}
          </span>
        </Link>

      </div>
    </div>
  );
}
