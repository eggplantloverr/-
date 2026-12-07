// オフラインでも開けるようにするだけ。記録(localStorage)は一切さわらない・送らない。
// 同じ場所の自分のファイルしかキャッシュしない(外部通信なし)。
// 開くたびに最新のファイルを取りにいく(ネットがないときだけ、保存してある版を使う)。
const CACHE = 'karada-log-v4';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.startsWith('karada-')).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const fallback = () => c.match(req, { ignoreSearch: true });
      try {
        const r = await Promise.race([
          fetch(req, { cache: 'no-cache' }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 4000)),
        ]);
        if (r && r.ok) { c.put(req, r.clone()); return r; }
        return (await fallback()) || r;
      } catch (err) {
        return (await fallback()) || Response.error();
      }
    }),
  );
});
