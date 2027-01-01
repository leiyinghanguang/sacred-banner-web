const ASSET_PREFIX = "/__cursor/assets";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;
  const path = url.pathname.replace(/^\//, "");
  if (!/^(art|audio)\//.test(path)) return;
  event.respondWith(
    fetch(event.request).then((response) => {
      if (response.ok) return response;
      return fetch(ASSET_PREFIX + "/" + path + url.search);
    }).catch(() => fetch(ASSET_PREFIX + "/" + path + url.search))
  );
});
