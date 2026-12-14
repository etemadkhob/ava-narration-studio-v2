// Cleanup Service Worker: removes any stale offline cache from older versions and unregisters itself
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch {
        // ignore cache delete failures
      }
      try {
        await self.registration.unregister();
      } catch {
        // ignore unregister failures
      }
      try {
        const windowClients = await self.clients.matchAll({
          type: 'window',
          includeUncontrolled: true,
        });
        for (const client of windowClients) {
          const url = new URL(client.url);
          if (url.hash && url.hash.startsWith('#/')) {
            url.hash = '';
          }
          await client.navigate(url.toString());
        }
      } catch {
        // ignore client navigation errors
      }
    })()
  );
});
