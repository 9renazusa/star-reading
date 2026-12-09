(function () {
  if (!('serviceWorker' in navigator)) return;
  window.addEventListener('load', async function () {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js', {
        scope: './', updateViaCache: 'none'
      });
      console.info('[STAR READING] Service Worker registered:', registration.scope);
      function updateReady() {
        console.info('[STAR READING] Update ready. Close all app tabs and reopen.');
      }
      if (registration.waiting) updateReady();
      registration.addEventListener('updatefound', function () {
        const worker = registration.installing;
        if (!worker) return;
        worker.addEventListener('statechange', function () {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) updateReady();
        });
      });
      navigator.serviceWorker.ready.then(function () {
        console.info('[STAR READING] Offline cache ready.');
      });
    } catch (error) {
      console.error('[STAR READING] Service Worker registration failed:', error);
    }
  });
})();
