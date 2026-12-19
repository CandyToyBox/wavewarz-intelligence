/* ww-cd.js: markup and motion for the shared CD (.wwcd), equalizer (.wweq) and orb plate (.wwplate).
   Styles are in ww-cd.css. Nothing here talks to a server.

   window.WWCd.html({ side:'a'|'b', art, name, tag, on, play, size, orb, disc })  -> the CD markup as a string
   window.WWCd.blank({ side, picking })                                          -> an empty side: a blank platinum disc with a plus
   window.WWEq.html(side)                                                        -> the equalizer markup as a string
   window.WWEq.set(el, on)     turn one equalizer on or off (el is the .wweq element, or any parent that holds one)
   window.WWEq.feed(el, bytes) drive the bars from real audio (a Uint8Array from an AnalyserNode). Optional.
   window.WWPlate.html({ img, alt, callouts }) -> the orb plate markup; callouts as on the Statz artist page.

   The equalizer moves only while it is on. Without real audio data it plays a steady beat-shaped motion, because the
   songs come from Audius and the browser will not let a page read the sound of another site's audio file. */
(function () {
  'use strict';
  if (window.WWCd) return;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var BASE = window.WW_ASSET_BASE || '';
  /* keep the spin phase when a page redraws the CD: the delay is the time already spent */
  function phase(period) { return '-' + ((Date.now() / 1000) % period).toFixed(2) + 's'; }

  var WWCd = {
    /* an empty side: a blank platinum disc with a plus in the hub. o = { side, picking } */
    blank: function (o) {
      o = o || {}; var side = o.side === 'b' ? 'b' : 'a';
      return '<div class="wwcd blank ' + side + (o.picking ? ' picking' : '') + '"><span class="wwcd-orb" aria-hidden="true"><img src="' + BASE + 'wave-id/wave-id-' + (side === 'a' ? 'aqua' : 'green') + '.jpeg" alt="" style="animation-delay:' + phase(90) + '"></span><span class="wwcd-blank" aria-hidden="true"><i></i></span></div>';
    },
    html: function (o) {
      o = o || {};
      var side = o.side === 'b' ? 'b' : 'a', art = o.art || '', name = o.name || '';
      var imgSrc = BASE + 'wave-id/wave-id-' + (side === 'a' ? 'aqua' : 'green') + '.jpeg';
      var mono = esc((name || '?').trim().charAt(0).toUpperCase());
      return '<div class="wwcd ' + side + (o.size ? ' ' + o.size : '') + (o.on ? ' on' : '') + '"' + (o.cdw ? ' style="--cdw:' + o.cdw + '"' : '') + '>' +
        (o.orb === false ? '' : '<span class="wwcd-orb" aria-hidden="true"><img src="' + imgSrc + '" alt="" style="animation-delay:' + phase(90) + '"></span>') +
        (o.disc === false ? '' : '<span class="wwcd-disc" aria-hidden="true"><b style="animation-delay:' + phase(3.2) + '"><img src="' + esc(art) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()"></b></span>') +
        '<div class="jc"><div class="jc-case"><div class="jc-spine"></div><div class="jc-art">' +
        (art ? '<img src="' + esc(art) + '" alt="' + (o.alt == null ? '' : esc(o.alt)) + '" loading="' + (o.lazy ? 'lazy' : 'eager') + '" referrerpolicy="no-referrer" onerror="this.remove()">' : '') +
        '<span class="mono" aria-hidden="true">' + mono + '</span></div></div>' +
        '<div class="jc-wrap" aria-hidden="true"><div class="jc-crease"></div><div class="jc-sheen"></div></div></div>' +
        (o.tag ? '<span class="wwcd-tag">' + esc(o.tag) + '</span>' : '') + (o.play || '') + '</div>';
    }
  };

  /* ---- equalizer ---- */
  var N = 24, live = [], raf = 0, t0 = performance.now();
  function bars(el) { return el._b || (el._b = Array.prototype.slice.call(el.children)); }
  var WWEq = {
    html: function (side, on) { if (on) setTimeout(kick, 0); return '<div class="wweq ' + (side === 'b' ? 'b' : 'a') + (on ? ' on' : '') + '" aria-hidden="true">' + new Array(N + 1).join('<i></i>') + '</div>'; },
    set: function (el, on) {
      if (!el) return;
      if (!el.classList.contains('wweq')) { el = el.querySelector('.wweq'); if (!el) return; }
      on = !!on;
      if (el.classList.contains('on') === on) return;
      el.classList.toggle('on', on);
      if (!on) { el._fed = 0; bars(el).forEach(function (b) { b.style.transform = ''; }); }
      kick();
    },
    feed: function (el, bytes) {
      if (!el || !bytes || !bytes.length) return;
      el._fed = performance.now();
      var b = bars(el), n = b.length, step = Math.max(1, Math.floor(bytes.length * .7 / n));
      for (var i = 0; i < n; i++) { var s = 0; for (var k = 0; k < step; k++) s += bytes[i * step + k] || 0; b[i].style.transform = 'scaleY(' + Math.max(.07, s / step / 255).toFixed(3) + ')'; }
    }
  };
  function frame(now) {
    raf = 0;
    var on = document.querySelectorAll('.wweq.on');
    if (!on.length) return;
    var t = (now - t0) / 1000;
    var beat = Math.pow(Math.abs(Math.sin(t * Math.PI * 2 * 1.03)), 3);   /* about 124 beats a minute */
    for (var e = 0; e < on.length; e++) {
      var el = on[e];
      if (el._fed && now - el._fed < 250) continue;                         /* real audio data wins */
      var b = bars(el), n = b.length, ph = (el.dataset.seed | 0) * 1.7;
      for (var i = 0; i < n; i++) {
        var low = 1 - Math.abs(i / n - .22) * 1.25;                          /* more energy in the lows, like music */
        var wob = .5 + .5 * Math.sin(t * (2.1 + (i % 7) * .43) + i * 1.9 + ph);
        var v = (.16 + .84 * wob * (.5 + .5 * beat)) * Math.max(.35, low);
        b[i].style.transform = 'scaleY(' + Math.min(1, Math.max(.07, v)).toFixed(3) + ')';
      }
    }
    if (!document.hidden && !RM) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !RM) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', kick);

  /* ---- orb plate ---- */
  var WWPlate = {
    html: function (o) {
      var cs = (o && o.callouts) || [];
      return '<div class="wwplate"><div class="wwplate-ring"><div><img src="' + esc(o.img) + '" alt="' + esc(o.alt || '') + '" width="1080" height="1080"></div></div>' +
        (cs.length ? '<svg class="wwplate-lines" viewBox="0 0 1760 1080" preserveAspectRatio="none" aria-hidden="true">' + cs.map(function (c) { return '<line x1="' + (340 + c.ax) + '" y1="' + c.ay + '" x2="' + (c.side === 'left' ? 316 : 1444) + '" y2="' + c.ly + '"/>'; }).join('') + '</svg>' : '') +
        cs.map(function (c) { return '<i class="wwplate-dot" aria-hidden="true" style="--ax:' + c.ax + ';--ay:' + c.ay + '"></i>'; }).join('') +
        (cs.length ? '<ul class="wwplate-cos" aria-label="What the Wave ID shows">' + cs.map(function (c) { return '<li class="wwplate-co ' + c.side + '" style="--ly:' + c.ly + '"><span class="k">' + esc(c.kicker) + '</span><strong>' + esc(c.title) + '</strong>' + (c.detail ? '<p>' + esc(c.detail) + '</p>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    }
  };

  window.WWCd = WWCd; window.WWEq = WWEq; window.WWPlate = WWPlate;
  /* any equalizer written straight into a page's HTML is filled with bars on load */
  function init() { Array.prototype.forEach.call(document.querySelectorAll('.wweq:empty'), function (el) { el.innerHTML = new Array(N + 1).join('<i></i>'); el.setAttribute('aria-hidden', 'true'); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
