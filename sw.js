const CACHE = 'daftary-pwa-v2';
const PRECACHE = [
  "/daftary/",
  "/daftary/index.html",
  "/daftary/apple-touch-icon.png",
  "/daftary/assets/node_modules/@expo-google-fonts/cairo/200ExtraLight/Cairo_200ExtraLight.4ebc824ed5df082492eceb0969893ab7.ttf",
  "/daftary/assets/node_modules/@expo-google-fonts/cairo/300Light/Cairo_300Light.8078edb223451b37ee9e678c3b4b2f73.ttf",
  "/daftary/assets/node_modules/@expo-google-fonts/cairo/400Regular/Cairo_400Regular.5dacd3d88fa294c5c6263d4041a34935.ttf",
  "/daftary/assets/node_modules/@expo-google-fonts/cairo/500Medium/Cairo_500Medium.700c074c00ff17e59cc58449cfb85e75.ttf",
  "/daftary/assets/node_modules/@expo-google-fonts/cairo/600SemiBold/Cairo_600SemiBold.a847fd89b0c852cfaa85478f1ef88612.ttf",
  "/daftary/assets/node_modules/@expo-google-fonts/cairo/700Bold/Cairo_700Bold.08f051a1822e014b22374926f1406d01.ttf",
  "/daftary/assets/node_modules/@expo-google-fonts/cairo/800ExtraBold/Cairo_800ExtraBold.5ce7df38518378257d6df38e39db5a6e.ttf",
  "/daftary/assets/node_modules/@expo-google-fonts/cairo/900Black/Cairo_900Black.5e8d1abc73e3cb2f4e4f28e8f1266810.ttf",
  "/daftary/favicon.ico",
  "/daftary/icon-192.png",
  "/daftary/icon-512.png",
  "/daftary/index.html",
  "/daftary/manifest.webmanifest",
  "/daftary/_expo/static/js/web/index-04b4da9252c59480abb6f0f511501f86.js"
];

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
        .catch(() => cached || caches.match('/daftary/index.html'));
      return cached || fetched;
    }),
  );
});
