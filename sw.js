// 画面のファイルを端末に置き、圏外でも開けるようにする。新しい版があれば、つながったときに入れ替える
const CACHE = 'shigoto-v1';
const FILES = ['./', 'icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

// 消すのは、このアプリの古い版だけ（同じ場所に置いた、ほかのアプリの分には触らない）
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('shigoto-') && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = u.pathname.endsWith('/index.html') ? './' : u.origin + u.pathname;
  const net = fetch(u.href, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const old = await (await caches.open(CACHE)).match(key);
    if (!old) return net;
    // 3秒待って返事がなければ、端末に置いた分で開く
    return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(ok => setTimeout(() => ok(old), 3000))]);
  })());
});
