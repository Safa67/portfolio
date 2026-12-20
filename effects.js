// Page-wide effects shared by every page: embers, scroll bar, card glow, rise-in, screenshot tilt.
(function () {
  'use strict';

  var each = function (selector, fn) { Array.prototype.forEach.call(document.querySelectorAll(selector), fn); };

  // a thin ember line that shows how far down the page you are
  var bar = document.createElement('div');
  bar.className = 'fx-progress';
  document.body.appendChild(bar);
  function progress() {
    var room = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (room > 0 ? Math.min(1, window.scrollY / room) : 0) + ')';
  }
  window.addEventListener('scroll', progress, { passive: true });
  window.addEventListener('resize', progress);
  progress();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // a warm light follows the pointer across cards
  each('.card', function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  // screenshots lean towards the mouse
  each('.shots a, .video', function (el) {
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = 'perspective(700px) rotateX(' + (-y * 7) + 'deg) rotateY(' + (x * 7) + 'deg) scale(1.02)';
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  });

  // sections of the sub pages rise in (the home page cards are handled by scene.js)
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('fx-in');
        seen.unobserve(entry.target);
      });
    });
    each('[data-rise] > *, .shots > *, .policy h2', function (el) {
      el.classList.add('fx-rise');
      seen.observe(el);
    });
  }

  // embers drifting up over the whole page
  var canvas = document.createElement('canvas');
  canvas.className = 'fx-embers';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var W, H, embers = [], last = 0;
  function size() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    embers = [];
    for (var i = 0; i < Math.min(60, Math.round(W / 24)); i++) {
      embers.push({ x: Math.random() * W, y: Math.random() * H, v: 14 + Math.random() * 34, s: Math.random() < 0.25 ? 4 : 2 });
    }
  }
  function tick(ms) {
    var dt = Math.min(0.033, (ms - last) / 1000 || 0);
    last = ms;
    ctx.clearRect(0, 0, W, H);
    embers.forEach(function (e, i) {
      e.y -= e.v * dt;
      e.x += Math.sin(ms / 700 + i) * 10 * dt;
      if (e.y < -4) { e.y = H; e.x = Math.random() * W; }
      ctx.fillStyle = i % 3 ? '#ff8a3d' : '#ffd27a';
      ctx.globalAlpha = 0.55 * (e.y / H);
      ctx.fillRect(Math.round(e.x), Math.round(e.y), e.s, e.s);
    });
    requestAnimationFrame(tick);
  }
  window.addEventListener('resize', size);
  size();
  requestAnimationFrame(tick);
})();
