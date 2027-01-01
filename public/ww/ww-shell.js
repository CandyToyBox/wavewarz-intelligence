/* Shared by every page; load it in <head>, before any page script.
   1. On wavewarz.com a missing money hook says "not connected" instead of pretending it worked, and ?demo= previews are off.
   2. One route map from these file names to wavewarz.com addresses (the React port can use the same table).
   3. Header: the wallet button and "My Catalog" for a connected wallet.
   Set window.WW_PRODUCTION = true or false before this file to override the host check. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(null);
  else factory(root);
})(typeof window !== 'undefined' ? window : this, function (win) {
  'use strict';

  /* Candy's decision 2026-12-14: the guide, the guided start, the arena page and the share card live on wavewarz.info, not wavewarz.com */
  var HOME = 'index-v2.html';
  var ROUTES = {
    'index.html': '/', 'index-v2.html': '/', 'quick-battles.html': '/quick-battles', 'audius-search.html': '/audius/search',
    'audius-connect.html': '/audius/connect', 'community-create.html': '/v2/community/create', 'tutorials.html': 'https://wavewarz.info/tutorials',
    'onboarding.html': 'https://wavewarz.info/onboarding', 'share-module.html': 'https://wavewarz.info/share-module', 'dj-wavy.html': '/dj-wavy/create', 'arena.html': 'https://wavewarz.info/arena', 'battle.html': '/v2/battles', '404.html': '/404', 'donate.html': '/donate-to-wavewarz', 'terms.html': '/terms', 'audius-callback.html': '/audius/callback'
  };

  /* The four pages wavewarz.info serves are the ones whose route starts with INFO. Everything else is wavewarz.com. */
  var COM = 'https://www.wavewarz.com', INFO = 'https://wavewarz.info';

  /* 'battle.html?id=12&launched=1' -> '/v2/battles/12?launched=1'. Anything that is not one of these files comes back unchanged. */
  /* site is 'com' (default) or 'info': the site the page is on. A page links to its own site with a plain path and to the other site with a full address. */
  function liveRoute(href, site) {
    var m = /^(?:\.\/)?([a-z0-9-]+\.html)(\?[^#]*)?(#.*)?$/i.exec(String(href || ''));
    if (!m || !ROUTES[m[1]]) return href;
    var file = m[1], q = new URLSearchParams((m[2] || '').slice(1)), hash = m[3] || '', path = ROUTES[file];
    if (site === 'info' && hash === '#tonight' && (file === 'index-v2.html' || file === 'index.html')) return '/calendar';   /* Schedule is the calendar on wavewarz.info; on wavewarz.com it scrolls to This week */
    var id = (q.get('id') || '').replace(/[^A-Za-z0-9_-]/g, '');
    if (file === 'battle.html') { if (!id) return '/quick-battles'; path += '/' + id; q.delete('id'); }
    if (file === 'dj-wavy.html' && id) { path = '/dj-wavy/' + id; q.delete('id'); }
    q.delete('demo');
    var s = q.toString();
    if (site === 'info') { if (path.indexOf(INFO) === 0) path = path.slice(INFO.length); else if (path.charAt(0) === '/' && file !== 'donate.html') path = COM + path; }   /* the Donate page is also served on wavewarz.info, so its footer button stays on the same site */
    return path + (s ? '?' + s : '') + hash;
  }

  /* What a battle's result counts as. The one place for this on every page (the same rule as wavewarz.info).
     x is a battle from /api/public/battles. lead is the side ahead in Charts ('a', 'b' or ''); left out, it is the bigger pool.
       winner   the stored winner
       tie      a Quick BattleZ where no song got 2 of 3: nobody won and nobody lost
       charts   DJ Wavy never gave a pick, so Charts decide (Candy, 2026-12-31)
       none     no pick and level Charts
       pending  live, or still waiting for the result */
  function result(x, lead, now) {
    function s(v) { return v === 'artist1' ? 'a' : v === 'artist2' ? 'b' : ''; }
    function r(kind, side) { return { kind: kind, side: side || '' }; }
    x = x || {}; now = now || Date.now();
    if (s(x.winnerSide)) return r('winner', s(x.winnerSide));
    var start = Date.parse(x.startedAt || x.createdAt), end = Date.parse(x.endsAt) || start + (x.battleDurationSeconds || 480) * 1000;
    if ((x.type || 'quick') !== 'quick' || !start || now < end) return r('pending');
    if (lead === undefined) { var a = +(x.artist1 && x.artist1.poolSol) || 0, b = +(x.artist2 && x.artist2.poolSol) || 0; lead = a === b ? '' : a > b ? 'a' : 'b'; }
    if (start < Date.parse('2026-07-22T00:00:00Z')) return lead ? r('winner', lead) : r('none');   /* ties were not recorded before this day */
    if (x.tie === true || x.winnerDecided === true) return r('tie');
    if (now < end + 30 * 60000) return r('pending');
    var f = x.factors || {}, judge = s(f.djWavyWinner), votes = [lead, s(f.pollWinner), judge];
    var got = function (k) { return votes.filter(function (v) { return v === k; }).length; };
    if (got('a') > 1) return judge ? r('winner', 'a') : r('charts', 'a');
    if (got('b') > 1) return judge ? r('winner', 'b') : r('charts', 'b');
    return !judge && lead ? r('charts', lead) : r('none');
  }

  /* A SOL amount in everyday money, for cost lines: 0.005 at $60 -> 'about 30 cents'. Empty when the price is not known. */
  function money(sol, price) {
    var usd = +sol * +price; if (!(usd > 0) || !isFinite(usd)) return '';
    var c = Math.round(usd * 100);
    return c < 1 ? 'less than 1 cent' : c === 1 ? 'about 1 cent' : c < 100 ? 'about ' + c + ' cents' : 'about $' + (c / 100).toFixed(2);
  }

  if (!win) return { liveRoute: liveRoute, ROUTES: ROUTES, result: result, money: money };
  win.WWResult = result;
  win.WWMoney = money;

  /* Covers: the logo sits under every cover (ww-base.css). When a cover has really loaded, its box is marked so the CD grooves go on
     the artwork and never on the logo. 'load' does not bubble, so this listens on the way down. */
  win.document.addEventListener('load', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.naturalWidth && t.matches('.qp-pair .v i b > img, .wwcd-disc b > img')) t.parentNode.setAttribute('data-cover', ''); }, true);

  var doc = win.document, loc = win.location;
  var SITE = win.WW_SITE === 'info' ? 'info' : 'com';   /* the pages copied to wavewarz.info set WW_SITE = 'info' before this file */
  var PROD = typeof win.WW_PRODUCTION === 'boolean' ? win.WW_PRODUCTION : /(^|\.)wavewarz\.(com|info)$/i.test(loc.hostname);
  win.WW_PRODUCTION = PROD;
  var W = win.WW = win.WW || {};

  /* ---------- 1. nothing pretends on the live site ---------- */
  if (PROD) {
    var q = new URLSearchParams(loc.search), changed = false;
    ['demo', 'state', 'step', 'data', 'formsUrl'].forEach(function (k) { if (q.has(k)) { q.delete(k); changed = true; } });
    if (q.get('id') === 'sample') { q.delete('id'); changed = true; }
    if (changed) { var s = q.toString(); win.history.replaceState(null, '', loc.pathname + (s ? '?' + s : '') + loc.hash); }

    var missing = function () {
      var e = new Error('This is not connected yet. Nothing was sent.');
      e.userMessage = e.message; e.notConnected = true;
      return Promise.reject(e);
    };
    ['connectWallet', 'reserve', 'launchNext', 'skipToFront', 'replaceTrack', 'buy', 'sell', 'withdraw', 'donate', 'votePoll',
      'breakdownCreate', 'connectAudius', 'getMyCatalog', 'resyncCatalog', 'resyncAudius', 'removeTrack', 'createCommunityBattle']
      .forEach(function (name) { if (typeof W[name] !== 'function') { W[name] = missing; missing.stub = true; } });
  }

  /* ---------- 2. routes ---------- */
  function go(href) {
    if (PROD) return liveRoute(href, SITE);
    return String(href).replace(/^index\.html/, HOME);   /* the homepage being handed over is index-v2.html */
  }
  win.WWRoute = go;
  function fix(a) {
    var h = a.getAttribute('href'); if (!h) return;
    var n = go(h); if (n !== h) a.setAttribute('href', n);
  }
  function fixAll() { Array.prototype.forEach.call(doc.querySelectorAll('a[href]'), fix); }
  ['pointerdown', 'click', 'auxclick', 'keydown'].forEach(function (type) {
    doc.addEventListener(type, function (e) { var a = e.target && e.target.closest && e.target.closest('a[href]'); if (a) fix(a); }, true);
  });

  /* ---------- 3. receipts ---------- */
  /* a "View transaction" link for any hook result or error that carries { signature } */
  win.WWTx = function (res) {
    var sig = res && res.signature;
    if (!sig || !/^[A-Za-z0-9]+$/.test(String(sig))) return null;
    var a = doc.createElement('a');
    a.className = 'ww-tx'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'View transaction';
    a.href = typeof W.explorerUrl === 'function' ? W.explorerUrl(sig) : 'https://explorer.solana.com/tx/' + sig;
    return a;
  };

  /* ---------- 4. header: wallet button and My Catalog ---------- */
  var address = '';
  function short(a) { return a.slice(0, 4) + '..' + a.slice(-4); }
  function paintWallet() {
    var nav = doc.querySelector('.nav-links'); if (!nav) return;
    var li = doc.getElementById('wwCatalogLink');
    if (address && !li) {
      li = doc.createElement('li'); li.id = 'wwCatalogLink';
      var a = doc.createElement('a'); a.href = go('audius-connect.html?mine=1'); a.textContent = 'My Catalog';
      li.appendChild(a); nav.appendChild(li);
    } else if (!address && li) li.remove();
    var btn = doc.querySelector('.nav-actions [data-ww-wallet], .nav-actions #wallet');
    if (btn && address) btn.textContent = short(address);
    if (btn && !address && btn.hasAttribute('data-ww-wallet')) btn.textContent = 'Connect wallet';
  }
  doc.addEventListener('ww-wallet', function (e) { address = (e.detail && e.detail.address) || ''; paintWallet(); });

  function ready() {
    fixAll();
    /* the homepage, queue and battle pages ship a plain link to wavewarz.com: it becomes the wallet button once a hook exists */
    var link = doc.querySelector('.nav-actions a.btn-primary[href*="wavewarz.com"]');
    if (link) link.setAttribute('data-ww-wallet', '');
    Array.prototype.forEach.call(doc.querySelectorAll('.nav-actions [data-ww-wallet], .nav-actions #wallet'), function (b) {
      if (!b.hasAttribute('data-ww-wallet') && !b.hasAttribute('data-ww-shell')) return;
      b.addEventListener('click', function (e) {
        if (typeof W.connectWallet !== 'function') return;
        e.preventDefault();
        Promise.resolve(W.connectWallet()).then(function (r) { if (r && r.address) doc.dispatchEvent(new CustomEvent('ww-wallet', { detail: r })); })
          .catch(function (err) { var m = (err && err.userMessage) || 'The wallet did not connect.'; b.textContent = 'Connect wallet'; b.title = m; if (win.WWSay) win.WWSay(m); });
      });
    });
    var known = typeof W.walletAddress === 'function' ? W.walletAddress() : '';
    if (known) address = known;
    paintWallet();
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', ready); else ready();
});
