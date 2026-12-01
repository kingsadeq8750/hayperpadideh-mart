import { CartProvider } from "./context/CartContext";
import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import './globals.css'
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister'

export const metadata: Metadata = {
  applicationName: 'هایپرمارت پدیده',
  title: 'هایپرمارت پدیده',
  description: 'فروشگاه اینترنتی هایپرمارت پدیده',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'پدیده',
  },
}

export const viewport: Viewport = {
  themeColor: '#173F32',
}

export const instant = false

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <Suspense fallback={null}>
          <ServiceWorkerRegister />
        </Suspense>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  )
}
