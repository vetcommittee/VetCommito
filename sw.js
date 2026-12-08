const CACHE_NAME = 'vetcommitto-cache-v5';
const EXTERNAL_CDNS = [
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  'https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js'
];

/* مسارات نسبية: تشتغل سواء الموقع على جذر الدومين أو داخل مجلد (github.io/VetCommito/) */
const urlsToCache = [
  './',
  'index.html',
  'intro.html',
  'myspace.html',
  'studentGuide.html',
  'map.html',
  'azkar.html',
  'tree.html',
  'gpa.html',
  'exams.html',
  'Qsbank.html',
  'honor.html',
  'honor-poster.js',
  'guide.html',
  'rules.html',
  'about.html',
  'doctors.html',
  'manifest.json',
  'logo.jpeg',
  'slogan.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => Promise.all([
      /* ملف مفقود ما بيخرّب التثبيت كله */
      ...urlsToCache.map(u => cache.add(u).catch(() => {})),
      ...EXTERNAL_CDNS.map(u => cache.add(new Request(u, { mode: 'no-cors' })).catch(() => {}))
    ])).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* الشبكة أولاً (عشان التعديلات تظهر فوراً)، وإذا ما في نت نرجع للكاش */
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return; /* ترك طلبات الفيديو الجزئية (Safari/iOS) للمتصفح مباشرة */

  const sameOrigin = new URL(req.url).origin === self.location.origin;
  const isAllowedCdn = EXTERNAL_CDNS.includes(req.url);
  if (!sameOrigin && !isAllowedCdn) return;

  event.respondWith(
    fetch(req).then(res => {
      if (res && (res.status === 200 || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() =>
      caches.match(req, { ignoreSearch: true }).then(
        hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined)
      )
    )
  );
});
