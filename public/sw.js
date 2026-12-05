const CACHE_NAME = 'hayper-padideh-v2'; // نسخه کش را تغییر دادیم تا کش قدیمی پاک شود
const urlsToCache = ['/', '/cart', '/login'];

self.addEventListener('install', (event) => {
  self.skipWaiting(); // اجازه بده نسخه جدید سریعتر فعال شود
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(urlsToCache);
    })
  );
});

self.addEventListener('activate', (event) => {
  // پاک کردن کش‌های قدیمی
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

self.addEventListener('fetch', (event) => {
  // استراتژی Network First: اول از اینترنت بگیر، اگر نشد از کش بده
  event.respondWith(
    fetch(event.request).catch(() => {
      return caches.match(event.request);
    })
  );
});
