
import type { Metadata, Viewport } from "next";
import "./globals.css";

import { CartProvider } from "./context/CartContext";
import { LanguageProvider } from "./context/LanguageContext";

import Link from "next/link";
import { Suspense } from "react";

import BottomNav from "./components/BottomNav";
import { SessionProvider } from "next-auth/react";

import RegisterSW from "./components/RegisterSW";
import PwaInstallPrompt from "./components/PwaInstallPrompt";
import { Toaster } from "react-hot-toast";

export const instant = false;

export const metadata: Metadata = {
  title: "هایپر پدیده | فروشگاه آنلاین",
  description: "تازه‌ترین میوه‌ها و گوشت‌ها",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#173F32",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="antialiased bg-gray-50 pb-16 md:pb-0 font-sans">
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              fontFamily: "Vazirmatn",
              borderRadius: "12px",
            },
          }}
        />

        <RegisterSW />

        <SessionProvider>
          <LanguageProvider>
            <Suspense
              fallback={
                <div className="p-10 text-center">
                  در حال بارگذاری...
                </div>
              }
            >
              <CartProvider>
                <header className="hidden md:flex bg-white shadow-sm p-4 justify-between items-center mb-6">
                  <div className="flex gap-6 font-bold text-gray-700">
                    <Link href="/" className="hover:text-blue-600">
                      فروشگاه
                    </Link>

                    <Link href="/cart" className="hover:text-blue-600">
                      🛒 سبد خرید
                    </Link>

                    <Link href="/admin" className="hover:text-blue-600">
                      ⚙️ پنل مدیریت
                    </Link>
                  </div>
                </header>

                {children}

                <BottomNav />

                <PwaInstallPrompt />
              </CartProvider>
            </Suspense>
          </LanguageProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
