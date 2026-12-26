/* Serve clean page URLs on local development servers. */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

var pages = {
  '/projects': '/assets/pages/projects.html',
  '/projects/': '/assets/pages/projects.html',
  '/contact': '/assets/pages/contact.html',
  '/contact/': '/assets/pages/contact.html'
};

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (!Object.prototype.hasOwnProperty.call(pages, url.pathname)) return;

  event.respondWith(fetch(pages[url.pathname], { cache: 'no-store' }));
});
