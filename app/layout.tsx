import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "./context/CartContext";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "هایپر پدیده | فروشگاه آنلاین",
  description: "تازه‌ترین میوه‌ها و گوشت‌ها",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="antialiased bg-gray-50">
        <Suspense fallback={<div className="p-10 text-center">در حال بارگذاری...</div>}>
          <CartProvider>
            <header className="bg-white shadow-sm p-4 flex justify-between items-center mb-6">
              <div className="flex gap-6 font-bold text-gray-700">
                <Link href="/" className="hover:text-blue-600">فروشگاه</Link>
                <Link href="/cart" className="hover:text-blue-600">🛒 سبد خرید</Link>
                <Link href="/admin" className="hover:text-blue-600">⚙️ پنل مدیریت</Link>
              </div>
            </header>
            {children}
          </CartProvider>
        </Suspense>
      </body>
    </html>
  );
}
