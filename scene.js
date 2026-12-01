// Hero scene made of Cinder Road art, and the optional "walk around the page" mode.
(function () {
  'use strict';

  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FRAME_W = 25, FRAME_H = 24;
  var RUN = [2, 10, 3, 11, 4, 12, 5, 13];
  var IDLE = [0, 1], JUMP = 6, FALL = 7;
  var art = {};
  var names = ['player', 'sky', 'skyline_far', 'village_huts', 'village_burning', 'village_trees', 'ground_top_var', 'ground_fill_var'];

  var hero = document.querySelector('.stage');
  var canvas = hero.querySelector('canvas');
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, scale = 3, scroll = 0, embers = [], playing = false;

  function sizeHero() {
    scale = Math.max(2, Math.floor(hero.clientHeight / 230));
    W = canvas.width = Math.ceil(hero.clientWidth / scale);
    H = canvas.height = Math.ceil(hero.clientHeight / scale);
    ctx.imageSmoothingEnabled = false;
    embers = [];
    for (var i = 0; i < Math.round(W / 7); i++) {
      embers.push({ x: Math.random() * W, y: Math.random() * H, v: 6 + Math.random() * 16, s: Math.random() < 0.2 ? 2 : 1 });
    }
  }

  function groundY() { return H - 22; }

  function layer(img, speed, bottom) {
    var x = -Math.floor((scroll * speed) % img.width);
    for (; x < W; x += img.width) ctx.drawImage(img, x, bottom - img.height);
  }

  function drawHero(time, dt) {
    var ground = groundY();
    // the sky picture keeps its moon at the right edge on every screen width
    var k = Math.max(W / art.sky.width, H / art.sky.height);
    ctx.drawImage(art.sky, W - art.sky.width * k, 0, art.sky.width * k, art.sky.height * k);
    layer(art.skyline_far, 0.12, ground - 14);
    layer(art.village_huts, 0.3, ground + 6);
    layer(art.village_burning, 0.55, ground + 22);
    layer(art.village_trees, 0.8, ground + 1);
    layer(art.ground_top_var, 1, ground + 16);
    layer(art.ground_fill_var, 1, ground + 32);
    if (!playing) {
      var frame = still ? 0 : RUN[Math.floor(time * 16) % RUN.length];
      ctx.drawImage(art.player, frame * FRAME_W, 0, FRAME_W, FRAME_H, Math.round(W * 0.22), ground - FRAME_H + 1, FRAME_W, FRAME_H);
    }
    for (var i = 0; i < embers.length; i++) {
      var e = embers[i];
      e.y -= e.v * dt;
      e.x += Math.sin(time * 1.7 + i) * 4 * dt - (playing ? 0 : 5 * dt);
      if (e.y < 0 || e.x < 0) { e.y = H; e.x = Math.random() * W; }
      ctx.fillStyle = i % 3 ? '#ff8a3d' : '#ffd27a';
      ctx.globalAlpha = Math.min(1, e.y / H + 0.15);
      ctx.fillRect(Math.round(e.x), Math.round(e.y), e.s, e.s);
    }
    ctx.globalAlpha = 1;
  }

  // ---------- walk around the page ----------
  var layerEl = document.querySelector('.play-layer');
  var pctx = layerEl.getContext('2d');
  var hud = document.querySelector('.hud');
  var pad = document.querySelector('.pad');
  var countEl = hud.querySelector('[data-count]');
  var doneEl = hud.querySelector('[data-done]');
  var GRAVITY = 1900, SPEED = 300, JUMP_V = -720, MAX_JUMPS = 3;
  var me, keys = {}, stars = [], got = 0;

  function sizeLayer() {
    var d = window.devicePixelRatio || 1;
    layerEl.width = Math.round(window.innerWidth * d);
    layerEl.height = Math.round(window.innerHeight * d);
    layerEl.style.width = window.innerWidth + 'px';
    layerEl.style.height = window.innerHeight + 'px';
    pctx.setTransform(d, 0, 0, d, 0, 0);
    pctx.imageSmoothingEnabled = false;
  }

  function bodyScale() { return window.innerWidth < 760 ? 2 : 3; }

  // Everything marked data-platform can be stood on, plus the ground of the hero scene.
  function platforms() {
    var list = [];
    document.querySelectorAll('[data-platform]').forEach(function (el) {
      var r = el.getBoundingClientRect();
      list.push({ left: r.left, right: r.right, top: r.top + window.scrollY });
    });
    var h = hero.getBoundingClientRect();
    list.push({ left: -50, right: window.innerWidth + 50, top: h.top + window.scrollY + groundY() * scale });
    return list;
  }

  function placeStars() {
    var spots = document.querySelectorAll('[data-star]');
    stars = Array.prototype.map.call(spots, function (el, i) { return { el: el, at: i % 2 ? 0.8 : 0.2, taken: false }; });
    got = 0;
    countEl.textContent = '0/' + stars.length;
    doneEl.hidden = true;
  }

  function start() {
    if (playing) return;
    playing = true;
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    sizeLayer();
    placeStars();
    var s = bodyScale();
    me = { x: window.innerWidth * 0.22, y: groundY() * scale - 220, vy: 0, left: false, jumps: 0, drop: 0, floor: false, time: 0, s: s };
    keys = {};
    layerEl.hidden = hud.hidden = pad.hidden = false;
    if (document.activeElement) document.activeElement.blur();
  }

  function stop() {
    if (!playing) return;
    playing = false;
    layerEl.hidden = hud.hidden = pad.hidden = true;
    document.documentElement.style.scrollBehavior = '';
  }

  function jump() {
    if (me.jumps >= MAX_JUMPS) return;
    me.vy = JUMP_V * (me.jumps ? 0.85 : 1);
    me.jumps++;
    me.floor = false;
  }

  function stepPlayer(dt) {
    var move = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    var half = 6 * me.s;
    me.time += dt;
    me.x = Math.max(half, Math.min(window.innerWidth - half, me.x + move * SPEED * dt));
    if (move) me.left = move < 0;
    me.drop = Math.max(0, me.drop - dt);
    var before = me.y;
    me.vy = Math.min(1100, me.vy + GRAVITY * dt);
    me.y += me.vy * dt;
    me.floor = false;
    var list = platforms();
    var bottom = list[list.length - 1].top; // hero ground
    var pageEnd = document.documentElement.scrollHeight - 4;
    if (me.vy >= 0) {
      var landing = null;
      list.forEach(function (p) {
        // the hero ground is a floor only while the character is still above it
        if (me.drop > 0 && p.top !== bottom) return;
        if (me.x + half * 0.6 < p.left || me.x - half * 0.6 > p.right) return;
        if (before <= p.top + 2 && me.y >= p.top && (!landing || p.top < landing.top)) landing = p;
      });
      if (landing && !(me.drop > 0)) { me.y = landing.top; me.vy = 0; me.floor = true; me.jumps = 0; }
    }
    if (me.y >= pageEnd) { me.y = pageEnd; me.vy = 0; me.floor = true; me.jumps = 0; }

    // the camera follows
    var onScreen = me.y - window.scrollY;
    var low = window.innerHeight * 0.72, high = window.innerHeight * 0.35;
    var target = onScreen > low ? me.y - low : onScreen < high ? me.y - high : null;
    if (target !== null) window.scrollTo(0, window.scrollY + (target - window.scrollY) * Math.min(1, dt * 8));
  }

  function drawStar(x, y, r) {
    pctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.45 : r;
      pctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    pctx.closePath();
    pctx.fillStyle = '#ffd27a';
    pctx.shadowColor = '#ff8a3d';
    pctx.shadowBlur = 16;
    pctx.fill();
    pctx.shadowBlur = 0;
  }

  function drawPlay(time) {
    pctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    var s = me.s;
    stars.forEach(function (star) {
      if (star.taken) return;
      var r = star.el.getBoundingClientRect();
      var x = r.left + r.width * star.at, y = r.top - 34 + Math.sin(time * 3 + star.at * 9) * 5;
      drawStar(x, y, 13);
      if (Math.abs(x - me.x) < 8 * s + 10 && Math.abs(y - (me.y - window.scrollY - 12 * s)) < 12 * s + 10) {
        star.taken = true;
        got++;
        countEl.textContent = got + '/' + stars.length;
        if (got === stars.length) doneEl.hidden = false;
      }
    });
    var frame = !me.floor ? (me.vy < 0 ? JUMP : FALL)
      : (keys.left || keys.right) ? RUN[Math.floor(me.time * 16) % RUN.length]
      : IDLE[Math.floor(me.time * 2) % IDLE.length];
    pctx.save();
    pctx.translate(Math.round(me.x), Math.round(me.y - window.scrollY));
    if (me.left) pctx.scale(-1, 1);
    // the soles are on the bottom row of the frame, the body a little left of its middle
    pctx.drawImage(art.player, frame * FRAME_W, 0, FRAME_W, FRAME_H, -10 * s, -(FRAME_H - 1) * s, FRAME_W * s, FRAME_H * s);
    pctx.restore();
  }

  var KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up', ArrowDown: 'down', KeyS: 'down' };

  function press(name) {
    if (name === 'up' && !keys.up) jump();
    if (name === 'down' && me.floor) { me.drop = 0.25; me.y += 3; me.floor = false; }
    keys[name] = true;
  }

  window.addEventListener('keydown', function (e) {
    if (!playing) return;
    if (e.key === 'Escape') { stop(); return; }
    var name = KEYMAP[e.code];
    if (!name || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) press(name);
  });
  window.addEventListener('keyup', function (e) { var n = KEYMAP[e.code]; if (n) keys[n] = false; });
  window.addEventListener('blur', function () { keys = {}; });
  pad.querySelectorAll('[data-key]').forEach(function (b) {
    var name = b.getAttribute('data-key');
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); b.setPointerCapture(e.pointerId); press(name); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, function () { keys[name] = false; }); });
  });
  document.querySelectorAll('[data-play]').forEach(function (b) { b.addEventListener('click', start); });
  hud.querySelector('[data-exit]').addEventListener('click', stop);
  window.addEventListener('resize', function () { sizeHero(); if (playing) sizeLayer(); if (still && art.sky) drawHero(0, 0); });

  // ---------- loop ----------
  var last = 0;
  function tick(ms) {
    var dt = Math.min(0.033, (ms - last) / 1000 || 0);
    last = ms;
    var heroSeen = window.scrollY < hero.offsetHeight;
    if (heroSeen && (!still || playing)) {
      if (!playing) scroll += 42 * dt;
      drawHero(ms / 1000, still ? 0 : dt);
    }
    if (playing) { stepPlayer(dt); drawPlay(ms / 1000); }
    requestAnimationFrame(tick);
  }

  var waiting = names.length;
  names.forEach(function (n) {
    var img = new Image();
    img.onload = function () {
      art[n] = img;
      if (--waiting) return;
      sizeHero();
      drawHero(0, 0);
      document.querySelectorAll('[data-play]').forEach(function (b) { b.hidden = false; });
      requestAnimationFrame(tick);
    };
    img.src = 'assets/game/' + n + '.png';
  });

  // ---------- cards rise in ----------
  var cards = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    cards.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('in'); seen.unobserve(entry.target); }
    });
  }, { threshold: 0.12 });
  cards.forEach(function (el) { seen.observe(el); });
})();
