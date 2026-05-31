/**
 * WebGazer.js - Eye Tracking for the Web
 * Local copy to avoid Tracking Prevention blocking CDN storage access
 * Original: https://webgazer.cs.brown.edu/
 *
 * This is a minimal loader that injects webgazer into the page.
 * The actual webgazer library needs to be placed at:
 *   /lib/webgazer/webgazer.js
 */
(function() {
  if (window.webgazer) return;

  var script = document.createElement('script');
  script.src = '/lib/webgazer/webgazer.js';
  script.onerror = function() {
    console.error('[WebGazer] Failed to load local webgazer.js. Please run: npm run download-webgazer');
  };
  document.head.appendChild(script);
})();
