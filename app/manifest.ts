import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'هایپر پدیده',
    short_name: 'هایپر پدیده',
    description: 'تازه‌ترین میوه‌ها و گوشت‌ها',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    id: '/',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    categories: ['shopping', 'food'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    screenshots: [
      {
        src: '/screenshots/home.png',
        sizes: '1080x1920',
        type: 'image/png',
        form_factor: 'narrow',
        label: 'صفحه اصلی',
      },
    ],
  }
}
