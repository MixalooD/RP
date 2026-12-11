// Offline-capable Service Worker (network-first for app assets with offline cache fallback) for GitHub Pages.
const scope = self.registration.scope;
const index = new URL('index.html', scope).href;
const stagedIndex = new URL('index.html?phonetics-staged', scope).href;
const cacheName = 'phonetics-study-v4:' + scope;
const fontCacheName = 'phonetics-fonts:' + scope;
const trainerCdn = 'https://cdn.tailwindcss.com/';
const trainerCacheName = 'phonetics-trainer-style:' + scope;
const appAssets = [
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
  'src/phonetics/app-shell.css',
  'src/phonetics/boot.js',
  'src/phonetics/app-shell.js',
  'src/phonetics/home.html',
  'src/phonetics/home.js',
  'src/phonetics/sky-data.js',
  'src/phonetics/sky-logic.js',
  'src/phonetics/lectures.html',
  'src/phonetics/lectures.js',
  'src/phonetics/lectures-data.js',
  'src/phonetics/training.html',
  'src/phonetics/training.js',
  'src/phonetics/training-data.js',
  'src/phonetics/training-logic.js',
  'src/phonetics/terms-trainer.html',
  'public/assets/aistudio/________j_________1__9e240210.html',
].map(path => new URL(path, scope).href);

async function downloadIndex() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(index, { cache: 'no-store', signal: controller.signal });
    if (!response.ok || !response.headers.get('Content-Type')?.includes('text/html')) {
      throw new Error('Cannot download the study site');
    }
    const bytes = await response.arrayBuffer();
    const decoder = new TextDecoder();
    if (!decoder.decode(bytes.slice(0, 2048)).includes('<meta name="phonetics-app" content="1">') ||
        !decoder.decode(bytes.slice(-120)).trimEnd().endsWith('</body></html>')) {
      throw new Error('Incomplete or unrecognized study site');
    }
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    const revision = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
    return new Response(bytes, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Phonetics-Revision': revision,
      },
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function precacheAssets(cache) {
  // The supplied trainer uses the Tailwind browser compiler; preserve it for offline sessions.
  try {
    const trainerCache = await caches.open(trainerCacheName);
    if (!(await trainerCache.match(trainerCdn))) {
      const response = await fetch(trainerCdn, { mode: 'no-cors' });
      if (response.ok || response.type === 'opaque') await trainerCache.put(trainerCdn, response);
    }
  } catch { /* Trainer assets still precache if the CDN is unavailable. */ }
  await Promise.allSettled(
    appAssets.map(async url => {
      const res = await fetch(new Request(url, { cache: 'no-cache' }));
      if (res.ok) await cache.put(url, res);
    })
  );
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await precacheAssets(cache);
    try {
      const page = await downloadIndex();
      await cache.put(index, page);
    } catch {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(k => (k.startsWith('phonetics-study') && k !== cacheName))
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (url.href === trainerCdn && request.mode === 'no-cors') {
    event.respondWith((async () => {
      const cache = await caches.open(trainerCacheName);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
      return response;
    })());
    return;
  }

  // Cache Google Fonts stylesheets and font files for clean offline typography.
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith((async () => {
      const fCache = await caches.open(fontCacheName);
      const cached = await fCache.match(request);
      if (cached) return cached;
      try {
        const fresh = await fetch(request);
        if (fresh.ok || fresh.type === 'opaque') {
          await fCache.put(request, fresh.clone());
        }
        return fresh;
      } catch {
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  const pageRequest = url.href === index ||
    (request.mode === 'navigate' && url.origin + url.pathname === scope);

  if (pageRequest) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const fresh = await downloadIndex();
        await cache.put(index, fresh.clone());
        return fresh;
      } catch {
        return await cache.match(index) || fetch(request);
      }
    })());
    return;
  }

  if (appAssets.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      try {
        const fresh = await fetch(new Request(url.href, { cache: 'no-cache' }));
        if (fresh.ok) {
          await cache.put(url.href, fresh.clone());
          return fresh;
        }
      } catch {}
      return await cache.match(url.href) || fetch(request);
    })());
  }
});

function revisionOf(response) {
  return response?.headers.get('X-Phonetics-Revision');
}

async function update(message) {
  const cache = await caches.open(cacheName);
  const active = await cache.match(index);
  const activeRevision = revisionOf(active);

  if (message.type === 'CHECK_UPDATE') {
    const downloaded = await downloadIndex();
    const revision = revisionOf(downloaded);
    await precacheAssets(cache);
    if (revision === activeRevision) {
      await cache.delete(stagedIndex);
      return { state: 'current' };
    }
    await cache.put(stagedIndex, downloaded);
    return { state: 'ready', revision };
  }

  const staged = await cache.match(stagedIndex);
  const stagedRevision = revisionOf(staged);

  if (message.type === 'APPLY_UPDATE') {
    if (activeRevision && activeRevision === message.revision) return { state: 'applied' };
    if (stagedRevision && stagedRevision === message.revision) {
      await cache.put(index, staged);
      await cache.delete(stagedIndex);
      await precacheAssets(cache);
      return { state: 'applied' };
    }
  }

  return stagedRevision ? { state: 'ready', revision: stagedRevision } : { state: 'current' };
}

// Serialize update checks and activations from multiple tabs/windows.
let queue = Promise.resolve();
self.addEventListener('message', event => {
  const reply = event.ports[0];
  const message = event.data;
  if (!reply || !event.source?.url.startsWith(scope) ||
      !['CHECK_UPDATE', 'GET_UPDATE', 'APPLY_UPDATE'].includes(message?.type)) return;
  queue = queue.then(() => update(message))
    .then(result => reply.postMessage(result))
    .catch(() => reply.postMessage({ state: 'error' }));
  event.waitUntil(queue);
});
