// Service worker «Постачання»: лише сповіщення. Сторінки не кешує, тому після оновлення сайту всі одразу бачать нову версію.
try {
  importScripts('firebase-config.js');
  importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
  firebase.initializeApp(self.FIREBASE_CONFIG);
  // Сповіщення з полем notification Firebase показує сам, а натискання відкриває посилання, яке передав сервер.
  firebase.messaging();
} catch (e) {
  // Без Firebase (наприклад, немає інтернету при встановленні) service worker однаково працює, просто без сповіщень.
}

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Прибираємо кеш старого service worker, щоб ніхто не застряг на старій версії сторінок.
    for (const key of await caches.keys()) await caches.delete(key);
    await self.clients.claim();
  })());
});

// Сповіщення, які показала сама сторінка (коли вона відкрита у фоновій вкладці).
self.addEventListener('notificationclick', event => {
  const url = event.notification.data && event.notification.data.url;
  if (!url) return;
  event.notification.close();
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const same = wins.find(w => w.url.split('#')[0] === url.split('#')[0]);
    if (same) return same.focus();
    return self.clients.openWindow(url);
  })());
});
