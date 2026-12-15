// Only cache public icons and fonts. Account data and API responses stay off disk.
const cacheName = "ct-assets-1";
const files = [
  "/favicon-192.png",
  "/favicon-512.png",
  "/maskable.png",
  "/font.woff2",
];
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheName).then((c) => c.addAll(files))),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method === "GET" &&
    url.origin === location.origin &&
    files.includes(url.pathname)
  )
    event.respondWith(
      caches.match(event.request).then((hit) => hit || fetch(event.request)),
    );
});
