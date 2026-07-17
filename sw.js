const CACHE_NAME = "rakkata-shell-v1.8.2";
const SHELL_FILES = ["./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_FILES))
  );
  // NOTE: no self.skipWaiting() here on purpose — the new service worker
  // stays "waiting" until the person taps "Update Sekarang" in the app.
  // That gives index.html a chance to show the update banner first,
  // instead of silently swapping the app shell under someone mid-read.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Person tapped "Update Sekarang" in the app -> index.html posts this message
// -> now it's safe to activate the new service worker immediately.
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Only cache-first the app shell itself. Everything else (Supabase API calls,
// fonts, the supabase-js library) always goes to the network, since novel
// content, comments, login, etc. must always be fresh/live.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const isShellFile = SHELL_FILES.some((f) => url.pathname.endsWith(f.replace("./", "/")) || url.pathname.endsWith(f.replace("./", "")));
  if (event.request.method === "GET" && url.origin === self.location.origin && isShellFile) {
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
  }
});
