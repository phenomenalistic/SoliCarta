import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const distDir = path.resolve('dist');
const files = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name !== 'sw.js' && entry.name !== '_headers' && entry.name !== 'index.html') {
      files.push('/' + path.relative(distDir, full).replace(/\\/g, '/'));
    }
  }
}

walk(distDir);
files.sort();

const hasher = crypto.createHash('sha1');
hasher.update(fs.readFileSync(path.join(distDir, 'index.html')));
for (const rel of files) {
  hasher.update(rel);
  hasher.update(fs.readFileSync(path.join(distDir, rel.slice(1))));
}
const hash = hasher.digest('hex').slice(0, 12);
const precacheList = ['/', ...files];

const sw = `const CACHE_PREFIX = 'solicarta-v3-';
const CACHE_NAME = CACHE_PREFIX + '${hash}';
const PRECACHE = ${JSON.stringify(precacheList)};

async function stripRedirect(res) {
  if (!res || !res.redirected) return res;
  const buf = await res.clone().arrayBuffer();
  return new Response(buf, {
    status: res.status,
    statusText: res.statusText,
    headers: new Headers(res.headers)
  });
}

async function fetchWithTimeout(req, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(req, { signal: controller.signal, cache: 'no-cache' });
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        PRECACHE.map(async (url) => {
          const res = await fetch(url, { cache: 'no-cache' });
          if (res.ok) {
            await cache.put(url, await stripRedirect(res));
          }
        })
      );
      await self.skipWaiting();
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
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const netRes = await fetchWithTimeout(req, 2500);
          if (netRes && netRes.ok) {
            const clean = await stripRedirect(netRes);
            await cache.put('/', clean.clone());
            return clean;
          }
        } catch {
          // offline or slow network: fall back to cache
        }
        const cached = (await cache.match('/')) || (await caches.match('/'));
        if (cached) return stripRedirect(cached);
        return fetch(req);
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req);
      if (cached) return stripRedirect(cached);
      const netRes = await fetch(req);
      if (netRes && netRes.ok && !netRes.redirected) {
        cache.put(req, netRes.clone()).catch(() => {});
      }
      return netRes;
    })()
  );
});
`;

fs.writeFileSync(path.join(distDir, 'sw.js'), sw);
console.log('Generated dist/sw.js (' + hash + ') with', precacheList.length, 'precached assets.');
