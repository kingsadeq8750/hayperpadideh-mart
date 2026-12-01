const CACHE_NAME = 'hypermart-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// استراتژی ساده: درخواست‌های API و Auth را کش نکن تا مشکل لاگین پیش نیاید
self.addEventListener('fetch', (event) => {
  if (event.request.url.includes('/api/')) {
    return; 
  }
  // بقیه درخواست‌ها را می‌توان بعداً برای آفلاین کش کرد
});
