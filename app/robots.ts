import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://hayperpadideh-mart.vercel.app"; // آدرس سایت خود را اینجا بگذارید

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/'], // مسیرهایی که نباید در گوگل دیده شوند
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
