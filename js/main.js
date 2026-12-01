/* main.js – UI behaviour: icons, background, ripple, nav, transitions, dialogs */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function icons() { if (window.lucide) lucide.createIcons(); }

  /* Floating particles */
  function particles() {
    var c = document.getElementById('particles'); if (!c || reduce) return;
    var ctx = c.getContext('2d'), w, h, dpr = Math.min(window.devicePixelRatio || 1, 2), list = [], raf;
    function size() {
      w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(70, Math.max(24, w * h / 22000)));
      list = []; for (var i = 0; i < n; i++) list.push({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.8 + .6,
        vx: (Math.random() - .5) * .25, vy: -(Math.random() * .35 + .08), a: Math.random() * .5 + .25, hue: Math.random() > .5 ? 265 : 215 });
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < list.length; i++) {
        var p = list[i]; p.x += p.vx; p.y += p.vy;
        if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; } if (p.x < -5) p.x = w + 5; if (p.x > w + 5) p.x = -5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832);
        ctx.fillStyle = 'hsla(' + p.hue + ',90%,75%,' + p.a + ')'; ctx.shadowColor = 'hsla(' + p.hue + ',90%,65%,.9)'; ctx.shadowBlur = 8; ctx.fill();
        for (var j = i + 1; j < list.length; j++) {
          var q = list[j], dx = p.x - q.x, dy = p.y - q.y, d = dx * dx + dy * dy;
          if (d < 9000) { ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(139,120,255,' + (.12 * (1 - d / 9000)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        }
      }
      raf = requestAnimationFrame(frame);
    }
    size(); frame();
    var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(size, 200); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) cancelAnimationFrame(raf); else frame(); });
  }

  /* Button ripple */
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.btn'); if (!b || b.disabled || reduce) return;
    var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2, el = document.createElement('span');
    el.className = 'ripple'; el.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
    b.appendChild(el); setTimeout(function () { el.remove(); }, 700);
  });

  /* Password show / hide */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-toggle-password]'); if (!t) return;
    var input = document.getElementById(t.dataset.togglePassword), show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    t.setAttribute('aria-pressed', show); t.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    input.focus();
  });

  /* Mobile navigation */
  function nav() {
    var b = document.querySelector('.burger'), n = document.getElementById('nav'); if (!b || !n) return;
    function set(open) { n.classList.toggle('open', open); b.setAttribute('aria-expanded', open); }
    b.addEventListener('click', function () { set(!n.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); b.focus(); } });
    document.addEventListener('click', function (e) { if (!e.target.closest('.topbar')) set(false); });
  }

  /* Page transitions + animated Login/Signup switch */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || a.target === '_blank') return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || !/\.html?$/.test(url.pathname)) return;
    e.preventDefault();
    var sw = a.closest('.switch'); if (sw && a.dataset.target) sw.dataset.active = a.dataset.target;
    var bar = document.createElement('div'); bar.className = 'page-progress'; document.body.appendChild(bar);
    requestAnimationFrame(function () { bar.style.width = '85%'; });
    document.body.classList.add('is-leaving');
    setTimeout(function () { location.href = a.href; }, sw ? 420 : 340);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) { document.body.classList.remove('is-leaving'); var b = document.querySelector('.page-progress'); if (b) b.remove(); } });

  /* Dialogs */
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open-dialog]');
    if (o) { var d = document.getElementById(o.dataset.openDialog); if (d && d.showModal) d.showModal(); }
    if (e.target.closest('[data-close-dialog]')) e.target.closest('dialog').close();
    if (e.target.tagName === 'DIALOG') e.target.close();
  });

  document.addEventListener('DOMContentLoaded', function () {
    icons(); particles(); nav();
    var y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
  });
})();
