import { readdirSync, readFileSync, statSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'

const dist = join(process.cwd(), 'dist')
const base = '/daftary'

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

if (!existsSync(dist)) {
  throw new Error('dist folder is missing. Run expo export first.')
}

const iconSrc = join(process.cwd(), 'assets', 'icon.png')
if (existsSync(iconSrc)) {
  copyFileSync(iconSrc, join(dist, 'icon-192.png'))
  copyFileSync(iconSrc, join(dist, 'icon-512.png'))
  copyFileSync(iconSrc, join(dist, 'apple-touch-icon.png'))
}

const files = walk(dist)
  .map((file) => `${base}/${relative(dist, file).replaceAll('\\', '/')}`)
  .filter((file) => !file.endsWith('/sw.js') && !file.endsWith('/.nojekyll') && !file.endsWith('/metadata.json'))

const sw = `const CACHE = 'daftary-pwa-v1';
const PRECACHE = ${JSON.stringify([`${base}/`, `${base}/index.html`, ...files], null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => undefined))),
    ).then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetched = fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          return response;
        })
        .catch(() => cached || caches.match('${base}/index.html'));
      return cached || fetched;
    }),
  );
});
`

writeFileSync(join(dist, 'sw.js'), sw)
writeFileSync(join(dist, '.nojekyll'), '')

const indexPath = join(dist, 'index.html')
let html = readFileSync(indexPath, 'utf8')
const tags = `
    <link rel="manifest" href="${base}/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}/apple-touch-icon.png" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="دفتري" />
    <meta name="theme-color" content="#f4f1ea" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <style>
      html, body, #root { height: 100%; margin: 0; background: #f4f1ea; }
      body { overflow: hidden; }
    </style>
    <script>
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('${base}/sw.js', { scope: '${base}/' });
      }
    </script>
`
if (!html.includes('manifest.webmanifest')) {
  html = html.replace('</head>', `${tags}</head>`)
  writeFileSync(indexPath, html)
}

console.log('PWA files prepared for GitHub Pages')
