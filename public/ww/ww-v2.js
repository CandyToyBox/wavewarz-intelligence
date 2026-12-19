/* WaveWarZ v2 layer: the Wave ID strand background with its mouse effect, and the "wavy" easter egg.
   Shared by every page that loads ww-v2.css. Nothing here is needed for a page to work. */
(function () {
  'use strict';
  if (window.__wwV2) return; window.__wwV2 = true;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;

  function start() {
    /* Background: Wave ID strands drift slowly; near the cursor they light up and bend away */
    if (window.self === window.top && !document.getElementById('v2Strands')) {   /* not inside an embedded panel */
      var c = document.createElement('canvas'); c.id = 'v2Strands'; c.setAttribute('aria-hidden', 'true');
      var v = document.createElement('div'); v.className = 'v2-vig'; v.setAttribute('aria-hidden', 'true');
      document.body.prepend(v); document.body.prepend(c);
      var x = c.getContext('2d'), W = 0, H = 0, dpr = Math.min(1.5, window.devicePixelRatio || 1), mx = -9999, my = -9999, sx = -9999, sy = -9999, t = 0, raf = 0, strands = [];
      var COLS = [[149, 254, 124], [126, 193, 251], [218, 236, 253]];
      var seed = function () { strands = []; var n = Math.round(Math.min(60, Math.max(24, W / 26))); for (var i = 0; i < n; i++) strands.push({ y: (i + .5) / n * H, a: Math.random() * 6.28, f: .0015 + Math.random() * .002, amp: 30 + Math.random() * 80, sp: .15 + Math.random() * .35, c: COLS[i % 3], w: Math.random() < .25 ? 1.3 : .8 }); };
      /* Reading shade: the strands part around words. A soft, feathered mask follows every line of text on the page, so a
         strand that drifts past, or lights up under the cursor, behind copy dims to a faint trace and comes back in the
         margins. The mask is painted once per scroll frame, never per animation frame. */
      var mk = document.createElement('canvas'), mm = mk.getContext('2d'), tnodes = [], mRaf = 0, gT = 0, rg = document.createRange();
      var SKIP = /^(SCRIPT|STYLE|NOSCRIPT|SVG|CANVAS|TEXTAREA|OPTION|SELECT|TITLE)$/i;
      var gather = function () {
        tnodes = []; var roots = document.querySelectorAll('main, footer'); if (!roots.length) roots = [document.body];
        for (var r = 0; r < roots.length; r++) {
          var w = document.createTreeWalker(roots[r], NodeFilter.SHOW_TEXT, { acceptNode: function (n) { if (!/\S/.test(n.nodeValue)) return 2; var p = n.parentElement; return (!p || SKIP.test(p.tagName) || p.closest('[aria-hidden="true"]')) ? 2 : 1; } });
          while (w.nextNode() && tnodes.length < 8000) tnodes.push(w.currentNode);
        }
      };
      var paintMask = function () {
        mk.width = c.width; mk.height = c.height; mm.setTransform(1, 0, 0, 1, 0, 0); mm.clearRect(0, 0, mk.width, mk.height);
        var OFF = 20000, n = 0; mm.fillStyle = '#000'; mm.shadowColor = '#000'; mm.shadowBlur = 16 * dpr; mm.shadowOffsetX = OFF;
        for (var i = 0; i < tnodes.length && n < 1200; i++) {
          var nd = tnodes[i], p = nd.parentElement; if (!p || !p.isConnected) continue;
          var b = p.getBoundingClientRect(); if (!b.width || b.bottom < -30 || b.top > H + 30 || b.right < 0 || b.left > W) continue;
          rg.selectNodeContents(nd); var rs = rg.getClientRects();
          for (var j = 0; j < rs.length; j++) { var q = rs[j]; if (q.width < 4 || q.height < 4 || q.bottom < -30 || q.top > H + 30) continue; mm.fillRect((q.left - 12) * dpr - OFF, (q.top - 9) * dpr, (q.width + 24) * dpr, (q.height + 18) * dpr); n++; }
        }
      };
      var queueMask = function () { if (mRaf) return; mRaf = requestAnimationFrame(function () { mRaf = 0; paintMask(); if (RM) draw(); }); };
      var draw = function () {
        x.clearRect(0, 0, W, H); sx += (mx - sx) * .18; sy += (my - sy) * .18;
        for (var i = 0; i < strands.length; i++) {
          var s = strands[i], hot = 0; x.beginPath();
          for (var px = -20; px <= W + 20; px += 16) {
            var py = s.y + Math.sin(px * s.f + s.a + t * s.sp) * s.amp + Math.sin(px * .011 + t * .3 + i) * 8;
            var dx = px - sx, dy = py - sy, d = Math.sqrt(dx * dx + dy * dy);
            if (d < 200) { var k = 1 - d / 200; py += (dy > 0 ? 1 : -1) * k * k * 34; hot = Math.max(hot, k); }
            if (px === -20) x.moveTo(px, py); else x.lineTo(px, py);
          }
          x.strokeStyle = 'rgba(' + s.c[0] + ',' + s.c[1] + ',' + s.c[2] + ',' + Math.min(.6, .1 + hot * .5) + ')'; x.lineWidth = s.w + hot * .7; x.stroke();
        }
        if (mk.width) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = .86; x.drawImage(mk, 0, 0); x.restore(); }
      };
      var size = function () { W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); seed(); gather(); paintMask(); draw(); };
      var loop = function () { t += .004; draw(); raf = requestAnimationFrame(loop); };
      addEventListener('resize', function () { clearTimeout(size.t); size.t = setTimeout(size, 150); });
      if (FINE && !RM) { addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; if (sx < -999) { sx = mx; sy = my; } }, { passive: true }); document.documentElement.addEventListener('pointerleave', function () { mx = my = -9999; }); }
      document.addEventListener('visibilitychange', function () { cancelAnimationFrame(raf); if (!document.hidden && !RM) loop(); });
      addEventListener('scroll', queueMask, { passive: true }); document.addEventListener('toggle', queueMask, true); addEventListener('transitionend', queueMask, true);
      new MutationObserver(function () { clearTimeout(gT); gT = setTimeout(function () { gather(); queueMask(); }, 180); }).observe(document.body, { childList: true, subtree: true });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { gather(); queueMask(); });
      addEventListener('load', function () { gather(); queueMask(); });
      size(); if (!RM) loop();
    }

    /* Easter egg: type "wavy" anywhere and DJ Wavy has something to say */
    if (!document.getElementById('v2Toast')) {
      var tst = document.createElement('div'); tst.className = 'v2-toast'; tst.id = 'v2Toast'; tst.setAttribute('role', 'status'); tst.setAttribute('aria-live', 'polite');
      tst.innerHTML = '<img id="v2TImg" src="' + (window.WW_ASSET_BASE || '') + 'djwavy/smug.webp" alt=""><p><b>DJ Wavy</b><span id="v2TTxt"></span></p>';
      document.body.appendChild(tst);
      var tt, LINES = [["If it's not genius, don't waste my time.", "smug"], ["I've heard better. I've also heard much worse.", "thinking"], ["Trade the one you believe in. I'll be judging.", "wink"], ["You found me. Now go vote.", "laughing"]];
      window.wavySays = window.wavySays || function (line, face) { document.getElementById('v2TTxt').textContent = line; document.getElementById('v2TImg').src = (window.WW_ASSET_BASE || '') + 'djwavy/' + (face || 'smug') + '.webp'; tst.classList.add('show'); clearTimeout(tt); tt = setTimeout(function () { tst.classList.remove('show'); }, 4200); };
      var buf = '';
      addEventListener('keydown', function (e) {
        if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
        if (!e.key || e.key.length !== 1) return;
        buf = (buf + e.key.toLowerCase()).slice(-4);
        if (buf === 'wavy') { var l = LINES[Math.floor(Math.random() * LINES.length)]; window.wavySays(l[0], l[1]); }
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
