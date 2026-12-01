import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // فعال کردن صریح Turbopack برای رفع خطای بیلد
  turbopack: {},
  
  // فعال کردن Cache Components به روش صحیح در Next.js 16
  // (به جای experimental.cacheComponents)
  cacheComponents: true,

  // سایر تنظیمات فعلی پروژه شما...
}

export default nextConfig
