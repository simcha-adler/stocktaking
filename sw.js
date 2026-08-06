// בכל פעם שאתה מעדכן את הקוד שלך, שנה את המספר כאן (למשל v2, v3)
const CACHE_NAME = 'inventory-app-v1.0';

const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './style.css',
  './lib.css',
  './lib/short.js',
  './lib/userFeedback.js',
  './lib/userFeedback.css',
  './lib/xslx.full.min.js',
  './js/app.js',
  './js/UI.js',
  './js/core/catalog.js',
  './js/core/inventory.js',
  './js/core/eventBus.js',
  './js/core/actions.js',
  './js/core/indexedDB.js',
  './js/core/lasters.js',
  './js/core/statistics.js',
  './js/core/settings.js',
  './js/core/logger.js',
  './js/services/sounds.js',
  './js/services/csv.js',
  './js/services/excel.js',
  './js/services/servicesManager.js',
  './js/services/restore.js',
  './js/services/install.js',
  './js/ui/addNewItem.js',
  './js/ui/counter.js',
  './js/ui/doubleScan.js',
  './js/ui/duplicateBarcode.js',
  './js/ui/home.js',
  './js/ui/modalsManager.js',
  './js/ui/wizardImport.js',
  './assest/icon-192.png',
  './assest/icon-512.png',
];

// אירוע התקנה - הורדת הקבצים למטמון
self.addEventListener('install', event => {
  // skipWaiting גורם לגרסה החדשה להשתלט מיד מבלי לחכות שהמשתמש יסגור את כל החלונות
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Opened cache: ', CACHE_NAME);
        for (const url of urlsToCache) cache.add(url);
      })
  );
});

// אירוע הפעלה (Activate) - ניקוי גרסאות ישנות
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          // אם המטמון הישן לא תואם לשם הגרסה הנוכחית - מחק אותו
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  // מבטיח שה-Service Worker החדש יטפל מיד בבקשות הרשת
  return self.clients.claim();
});

// אירוע משיכה (Fetch) - הגשת הקבצים מהמטמון כשאפשר
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        return response || fetch(event.request);
      })
  );
});