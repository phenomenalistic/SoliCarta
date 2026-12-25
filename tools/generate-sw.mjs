import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const distDir = path.resolve('dist');
const files = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name !== 'sw.js' && entry.name !== '_headers') {
      files.push('/' + path.relative(distDir, full).replace(/\\/g, '/'));
    }
  }
}

walk(distDir);
files.sort();

const hasher = crypto.createHash('sha1');
for (const rel of files) {
  hasher.update(rel);
  hasher.update(fs.readFileSync(path.join(distDir, rel.slice(1))));
}
const hash = hasher.digest('hex').slice(0, 12);
const precacheList = ['/', ...files];

const sw = `const CACHE_PREFIX = 'solicarta-v2-';
const CACHE_NAME = CACHE_PREFIX + '${hash}';
const PRECACHE = ${JSON.stringify(precacheList)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const existing = await caches.keys();
      const hasLegacyCache = existing.some((k) => !k.startsWith(CACHE_PREFIX));
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(PRECACHE);
      if (hasLegacyCache) {
        await self.skipWaiting();
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(CACHE_NAME)
        .then((cache) => cache.match('/index.html').then((r) => r || cache.match('/')))
        .then((cached) => cached || fetch(req))
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME)
      .then((cache) => cache.match(req))
      .then((cached) => cached || fetch(req))
  );
});
`;

fs.writeFileSync(path.join(distDir, 'sw.js'), sw);
console.log('Generated dist/sw.js (' + hash + ') with', precacheList.length, 'precached assets.');
