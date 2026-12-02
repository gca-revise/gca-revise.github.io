// Service worker: lets GCA Revise be installed and still open with no internet.
//
// Rule: NETWORK FIRST. When online, every file comes fresh from the website, exactly as without
// this file, so nobody is ever stuck on an old version. A copy of each file is kept, and the copy
// is only used when the network fails (no Wi-Fi, flaky signal).
//
// Only this site's own files are kept. Sign-in and saved progress (Supabase, a different address)
// are never touched or stored here, so no student information is in these copies.

const CACHE = "gca-revise-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  // Remove copies from any older version of this file, then take charge of open pages.
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase and anything else: leave alone
  if (url.pathname.endsWith("/tests.html")) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && res.type === "basic") {
          const copy = res.clone();
          // Each publish adds ?v=<code> to file addresses; replace the old copy of the same file
          // so the store does not keep growing.
          event.waitUntil(
            caches.open(CACHE)
              .then((cache) => cache.delete(req, { ignoreSearch: true }).then(() => cache.put(req, copy)))
              .catch(() => {})
          );
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => {
          if (hit) return hit;
          // Opening the app offline: fall back to the saved home page.
          if (req.mode === "navigate") return caches.match("./", { ignoreSearch: true })
            .then((home) => home || caches.match("index.html", { ignoreSearch: true }));
          return Response.error();
        })
      )
  );
});
