// Draws the class reminder again when one of its buttons is tapped
importScripts('/js/notif-card.js?v=3');

const CACHE_NAME = 'registerly-cache-v82';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/css/style.css',
  '/css/tailwind.css',
  '/css/theme.css',
  '/fonts/plus-jakarta-sans.woff2',
  '/fonts/noto-sans-malayalam.woff2',
  '/js/i18n.js',
  '/js/api.js',
  '/js/notif-card.js',
  '/js/app.js',
  '/js/home.js',
  '/css/home.css',
  '/js/pages.js',
  '/js/student.js',
  '/js/lists.js',
  '/js/storage.js',
  '/js/archive.js',
  '/js/report.js',
  '/js/print.js',
  '/css/print.css',
  '/js/teacherlog.js',
  '/css/pages.css',
  '/css/account.css',
  '/css/lists.css',
  '/css/storage.css',
  '/css/student.css',
  '/css/desktop.css',
  '/js/workspace.js',
  '/js/promotion.js',
  '/js/guide-pdf.js',
  '/js/back.js',
  '/manifest.json',
  '/icons/mamba-logo.png',
  '/icons/mamba-icon-teal.jpg',
  '/icons/mamba-icon-peach.jpg',
  '/icons/mamba-icon-mint.jpg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/book-modern.svg',
  '/icons/book-modern.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Only handle GET requests
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  // Never intercept cross-origin CDN/font/image requests in the Service Worker
  if (url.origin !== self.location.origin) {
    return;
  }
  // Never cache authenticated API responses, Service Worker script itself, or user uploads
  if (url.pathname === '/sw.js' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) {
    return;
  }

  // Network-first for same-origin static assets, safe fallback to cache when offline
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          const rootCached = await caches.match('/');
          if (rootCached) return rootCached;
        }
        return Response.error();
      })
  );
});

// Notification click handler: handles Snooze and OK actions and app opening
self.addEventListener('notificationclick', (event) => {
  const action = event.action;
  // "View all" and "Back" only change the picture; the notification stays
  if (event.notification.data?.kind === 'schedule' && (action === 'list' || action === 'card')) {
    event.waitUntil(notifRefresh(self.registration, event.notification, action));
    return;
  }
  event.notification.close();
  const tag = event.notification.tag || '';

  if (action === 'snooze') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        clientList.forEach((client) => {
          client.postMessage({ type: 'NOTIFICATION_SNOOZED', tag });
        });
      })
    );
    return;
  }

  if (action === 'ok') {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        clientList.forEach((client) => {
          client.postMessage({ type: 'NOTIFICATION_DISMISSED', tag });
        });
      })
    );
    return;
  }

  // Default click: focus or open app
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});
