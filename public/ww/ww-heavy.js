/* Heavy media for the wavewarz.com pages: loads late, and from wavewarz.info when the host page sets it.
 *
 * Markup puts the big files in `data-heavy-src` instead of `src`, so nothing heavy downloads while the page loads.
 *   - <source data-heavy-src="wave-id/wave-id-loop-ice.mp4">  background loop: fetched after the page is idle, skipped on Data Saver or reduced motion (the poster stays)
 *   - <model-viewer data-heavy-src="djwavy.glb">               3D DJ Wavy: fetched only when it is near the screen
 * Set `window.WW_HEAVY_BASE = 'https://wavewarz.info/ww/'` before this script (the bridge does) and the files come from wavewarz.info
 * (the wavewarz-intelligence repo, public/ww/), so they are not stored in or served by wavewarz.com. Unset (the prototype), the same
 * relative paths load from this folder. The games use the same base (see battle.html). See SITE-BOUNDARY.md.
 */
(function () {
  'use strict';
  var HB = window.WW_HEAVY_BASE || '';
  function url(p) { return HB + p; }

  /* background loops */
  var srcs = document.querySelectorAll('source[data-heavy-src]');
  function startLoops() {
    var saver = navigator.connection && navigator.connection.saveData;
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (saver || still) return;
    Array.prototype.forEach.call(srcs, function (s) {
      s.src = url(s.getAttribute('data-heavy-src'));
      var v = s.parentNode; if (v && v.load) { v.load(); var p = v.play && v.play(); if (p && p.catch) p.catch(function () {}); }
    });
  }
  if (srcs.length) {
    var go = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(startLoops); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }

  /* 3D model: only when near the screen */
  var models = document.querySelectorAll('model-viewer[data-heavy-src]');
  function fill(m) { m.setAttribute('src', url(m.getAttribute('data-heavy-src'))); m.removeAttribute('data-heavy-src'); }
  Array.prototype.forEach.call(models, function (m) {
    if (!('IntersectionObserver' in window)) { fill(m); return; }
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fill(m); } }, { rootMargin: '400px 0px' });
    io.observe(m);
  });
})();
