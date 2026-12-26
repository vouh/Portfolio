/* Local preview support for Live Server and files opened directly from disk. */
(function () {
  var isFile = window.location.protocol === 'file:';
  var host = window.location.hostname;
  var isLocal = isFile || host === 'localhost' || host === '127.0.0.1' ||
    host === '[::1]' || /^192\.168\./.test(host) || /^10\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
  if (!isLocal) return;

  var pages = {
    '/': '/index.html',
    '/projects': '/assets/pages/projects.html',
    '/projects/': '/assets/pages/projects.html',
    '/contact': '/assets/pages/contact.html',
    '/contact/': '/assets/pages/contact.html'
  };

  function split(value) {
    var match = value.match(/^([^?#]*)(.*)$/);
    return { path: match[1], suffix: match[2] };
  }

  function isPage(path) {
    return Object.prototype.hasOwnProperty.call(pages, path);
  }

  var root = '/';
  if (isFile) {
    var current = window.location.href.split('#')[0].split('?')[0];
    root = new URL(/\/assets\/pages\/[^/]*$/.test(current) ? '../../' : './', current).href;
  }

  function fixElement(el, fileMode) {
    if (el.nodeType !== 1) return;
    ['href', 'src'].forEach(function (attr) {
      var value = el.getAttribute(attr);
      if (!value || value.charAt(0) !== '/' || value.charAt(1) === '/') return;
      var parts = split(value);
      if (fileMode) {
        var target = el.tagName === 'A' && isPage(parts.path) ? pages[parts.path] : parts.path;
        el.setAttribute(attr, root + target.slice(1) + parts.suffix);
      } else if (el.tagName === 'A' && attr === 'href' && isPage(parts.path)) {
        el.setAttribute(attr, pages[parts.path] + parts.suffix);
      }
    });
  }

  function fixTree(node, fileMode) {
    fixElement(node, fileMode);
    if (node.querySelectorAll) {
      node.querySelectorAll('[href], [src]').forEach(function (el) {
        fixElement(el, fileMode);
      });
    }
  }

  function useDirectFiles(fileMode) {
    fixTree(document.documentElement, fileMode);
    new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          fixTree(node, fileMode);
        });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (isFile) {
    useDirectFiles(true);
    return;
  }

  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    useDirectFiles(false);
    return;
  }

  var ready = navigator.serviceWorker.register('/local-sw.js', { scope: '/' })
    .then(function () { return navigator.serviceWorker.ready; })
    .then(function () {
      if (navigator.serviceWorker.controller) return true;
      return new Promise(function (resolve) {
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          resolve(Boolean(navigator.serviceWorker.controller));
        }, { once: true });
        setTimeout(function () {
          resolve(Boolean(navigator.serviceWorker.controller));
        }, 2000);
      });
    })
    .catch(function () { return false; })
    .then(function (controlled) {
      if (!controlled) useDirectFiles(false);
      return controlled;
    });

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link || (link.target && link.target !== '_self')) return;
    var href = link.getAttribute('href');
    var parts = split(href);
    if (!isPage(parts.path) || navigator.serviceWorker.controller) return;

    event.preventDefault();
    ready.then(function (controlled) {
      window.location.href = controlled ? href : pages[parts.path] + parts.suffix;
    });
  });
})();
