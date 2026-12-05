import { MetadataRoute } from 'next'
import { prisma } from "../lib/prisma"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://hayperpadideh-mart.vercel.app"; // آدرس سایت خود را اینجا بگذارید

  // دریافت تمام محصولات از دیتابیس
  const products = await prisma.product.findMany({
    select: { id: true, createdAt: true },
  });

  // ساخت لینک برای هر محصول
  const productUrls = products.map((product) => ({
    url: `${baseUrl}/products/${product.id}`,
    lastModified: product.createdAt,
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  // لینک صفحات اصلی
  const routes = ['', '/cart', '/login', '/register'].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: route === '' ? 1.0 : 0.5,
  }));

  return [...routes, ...productUrls];
}
