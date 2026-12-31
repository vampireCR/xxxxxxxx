/* Apple Book — winter switch and the year-end archive stamp. The snow itself lives in applebook-snow.js. */
(function () {
  'use strict';
  if (window.__abWinterLoaded) return;
  window.__abWinterLoaded = true;

  var STORE_KEY = 'applebook-winter';
  var STAMP_KEY = 'applebook-winter-stamp';
  var doc = document, root = doc.documentElement;
  var TAU = Math.PI * 2;

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function mq(q) { return window.matchMedia ? matchMedia(q) : null; }
  function listen(m, fn) { if (!m) return; if (m.addEventListener) m.addEventListener('change', fn); else if (m.addListener) m.addListener(fn); }

  var enabled = lsGet(STORE_KEY) !== 'off';
  var btn;

  function injectStyle() {
    var s = doc.createElement('style');
    s.id = 'applebook-winter-style';
    s.textContent =
      '#ab-winter-toggle{position:fixed;left:max(12px,env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:31;width:36px;height:36px;padding:0;display:grid;place-items:center;border-radius:50%;cursor:pointer;color:#d6dce4;background:rgba(30,26,30,.62);border:1px solid rgba(255,255,255,.18);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 4px 14px rgba(0,0,0,.28);opacity:.62;transition:opacity .2s,transform .35s cubic-bezier(.34,1.56,.64,1),background .2s;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
      'html.tg-on #ab-winter-toggle{bottom:calc(98px + env(safe-area-inset-bottom,0px))}' +
      '#ab-winter-toggle:hover,#ab-winter-toggle:focus-visible{opacity:1}' +
      '#ab-winter-toggle:focus-visible{outline:2px solid rgba(236,240,245,.8);outline-offset:2px}' +
      '#ab-winter-toggle:active{transform:scale(.9)}' +
      '#ab-winter-toggle svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;display:block;transition:opacity .2s,transform .6s cubic-bezier(.2,.8,.2,1)}' +
      '#ab-winter-toggle[aria-pressed="true"] svg{transform:rotate(60deg)}' +
      '#ab-winter-toggle[aria-pressed="false"] svg{opacity:.45}' +
      '#ab-winter-toggle[aria-pressed="false"]::after{content:"";position:absolute;width:22px;height:1.6px;background:currentColor;border-radius:2px;transform:rotate(-45deg)}' +
      ':root[data-theme="light"] #ab-winter-toggle{color:#4a5059;background:rgba(246,244,246,.78);border-color:rgba(0,0,0,.14);box-shadow:0 4px 14px rgba(0,0,0,.12)}' +
      '@media (prefers-color-scheme:light){:root:not([data-theme="dark"]) #ab-winter-toggle{color:#4a5059;background:rgba(246,244,246,.78);border-color:rgba(0,0,0,.14);box-shadow:0 4px 14px rgba(0,0,0,.12)}}';
    doc.head.appendChild(s);
  }

  function icon() {
    var ns = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(ns, 'svg'), p = doc.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.6 12 7l2.5-2.4M9.5 19.4 12 17l2.5 2.4M3.6 10.6 7 11.2 6 14.4M20.4 13.4 17 12.8l1 3.2M20.4 10.6 17 11.2l1 3.2M3.6 13.4 7 12.8 6 9.6');
    svg.appendChild(p); return svg;
  }

  function applyState() {
    root.classList.toggle('ab-winter-on', enabled);
    btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    btn.setAttribute('aria-label', enabled ? 'Turn snow off' : 'Turn snow on');
    if (window.AppleBookSnow) window.AppleBookSnow.redraw();
  }
  function setEnabled(on) { enabled = !!on; lsSet(STORE_KEY, enabled ? 'on' : 'off'); applyState(); }

  /* ---------------- archive stamp ---------------- */
  var STAMP_ROUTES = { chronicleHome: 1, tgblogs: 1, home: 1 };
  function stampInfo(now) {
    var y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    if (m === 11 && d >= 1) {
      var ny = new Date(y + 1, 0, 1), ms = ny - now, days = Math.ceil(ms / 864e5);
      if (ms <= 864e5) { var h = Math.max(0, Math.floor(ms / 36e5)); return { vol: y, big: String(h), unit: h === 1 ? 'hour' : 'hours', line: 'until this volume is sealed' }; }
      return { vol: y, big: String(days), unit: days === 1 ? 'day' : 'days', line: 'until this volume is sealed' };
    }
    if (m === 0 && d <= 7) return { vol: y, big: String(y), unit: '', line: 'volume ' + y + ' is open. First entry is yours.' };
    return null;
  }
  function todayKey(n) { return n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate(); }

  function ensureStamp() {
    var ct = doc.getElementById('ct'); if (!ct) return;
    var route = window.R && window.R.p, existing = ct.querySelector('.ab-winter-stamp');
    var now = new Date(), info = stampInfo(now);
    var ok = info && STAMP_ROUTES[route] && lsGet(STAMP_KEY) !== todayKey(now);
    if (!ok) { if (existing) existing.remove(); return; }
    if (existing) return;
    var el = doc.createElement('aside');
    el.className = 'ab-winter-stamp'; el.setAttribute('role', 'note');
    el.innerHTML = '<span class="ab-ws-seal" aria-hidden="true"><b>' + info.big + '</b>' + (info.unit ? '<em>' + info.unit + '</em>' : '') + '</span>' +
      '<span class="ab-ws-text"><span class="ab-ws-vol">Archive, volume ' + info.vol + '</span><span class="ab-ws-line">' + info.line + '</span></span>' +
      '<button type="button" class="ab-ws-x" aria-label="Hide until tomorrow">×</button>';
    el.setAttribute('aria-label', info.big + (info.unit ? ' ' + info.unit + ' ' : ' ') + info.line);
    el.querySelector('.ab-ws-x').addEventListener('click', function () { lsSet(STAMP_KEY, todayKey(new Date())); el.classList.add('out'); setTimeout(function () { el.remove(); }, 260); });
    ct.insertBefore(el, ct.firstChild);
  }
  var stampT = 0;
  function scheduleStamp() { clearTimeout(stampT); stampT = setTimeout(ensureStamp, 60); }

  function init() {
    if (!doc.body) return;
    injectStyle();
    btn = doc.createElement('button'); btn.id = 'ab-winter-toggle'; btn.type = 'button'; btn.title = 'Winter snow';
    btn.appendChild(icon());
    btn.addEventListener('click', function () { setEnabled(!enabled); });
    doc.body.appendChild(btn);
    applyState();
    var ct = doc.getElementById('ct');
    if (ct && window.MutationObserver) new MutationObserver(function (m) {
      for (var i = 0; i < m.length; i++) { var n = m[i].addedNodes; for (var j = 0; j < n.length; j++) if (!(n[j].classList && n[j].classList.contains('ab-winter-stamp'))) { scheduleStamp(); return; } }
    }).observe(ct, { childList: true });
    ensureStamp();
    setInterval(function () { var s = doc.querySelector('.ab-winter-stamp'); if (s && !doc.hidden) { s.remove(); ensureStamp(); } }, 60000);
    window.AppleBookWinter = {
      enable: function () { setEnabled(true); }, disable: function () { setEnabled(false); },
      toggle: function () { setEnabled(!enabled); }, isEnabled: function () { return enabled; }
    };
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
