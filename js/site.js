/* Falkmere Interactive: small progressive enhancements, no dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.site-header');

  /* Header: solid once the page scrolls */
  function onScroll() {
    header.classList.toggle('is-stuck', window.scrollY > 24);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Mobile menu */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  function setMenu(open) {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      setMenu(!header.classList.contains('is-open'));
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  /* Highlight the section in view */
  var links = Array.prototype.slice.call(document.querySelectorAll('.site-nav a[href^="#"]'));
  var sections = links
    .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
    .filter(Boolean);
  function markActive() {
    var line = window.scrollY + window.innerHeight * 0.4;
    var current = sections[0];
    sections.forEach(function (s) {
      if (s.offsetTop <= line) current = s;
    });
    links.forEach(function (a) {
      a.classList.toggle('is-active', !!current && a.getAttribute('href') === '#' + current.id);
    });
  }
  if (sections.length) {
    markActive();
    window.addEventListener('scroll', markActive, { passive: true });
    window.addEventListener('resize', markActive);
  }

  /* Reveal on scroll + count-up */
  function countUp(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (reduceMotion || !isFinite(target)) return;
    var start = performance.now();
    var duration = 1400;
    function frame(now) {
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 4);
      el.textContent = Math.round(target * eased).toLocaleString('en-GB');
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        entry.target.querySelectorAll('[data-count]').forEach(countUp);
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Hero planet: stop the orbit for people who prefer no motion */
  if (reduceMotion) {
    document.querySelectorAll('svg').forEach(function (svg) {
      if (svg.pauseAnimations) svg.pauseAnimations();
    });
  }

  /* Star field */
  var canvas = document.getElementById('stars');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var stars = [];
  var streak = null;
  var w = 0, h = 0, dpr = 1, raf = 0;

  function seed() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = Math.round(Math.min(260, (w * h) / 6500));
    stars = [];
    for (var i = 0; i < count; i++) {
      var tint = Math.random();
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() < 0.08 ? 1.5 : Math.random() * 0.9 + 0.3,
        a: Math.random() * 0.55 + 0.15,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.9 + 0.3,
        drift: Math.random() * 0.05 + 0.01,
        color: tint < 0.07 ? '236,90,90' : tint < 0.18 ? '76,224,210' : '231,242,245'
      });
    }
  }

  function draw(time) {
    var t = time / 1000;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var alpha = reduceMotion ? s.a : s.a * (0.6 + 0.4 * Math.sin(t * s.speed + s.phase));
      if (!reduceMotion) {
        s.x -= s.drift;
        if (s.x < -2) s.x = w + 2;
      }
      ctx.fillStyle = 'rgba(' + s.color + ',' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (reduceMotion) return;

    if (!streak && Math.random() < 0.0035) {
      streak = { x: Math.random() * w * 0.8 + w * 0.2, y: Math.random() * h * 0.5, life: 0 };
    }
    if (streak) {
      streak.life += 0.022;
      var len = 150;
      var x = streak.x - streak.life * 520;
      var y = streak.y + streak.life * 230;
      var fade = Math.sin(Math.min(1, streak.life) * Math.PI);
      var grad = ctx.createLinearGradient(x, y, x + len, y - len * 0.44);
      grad.addColorStop(0, 'rgba(236,90,90,' + (0.9 * fade).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(236,90,90,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y - len * 0.44);
      ctx.stroke();
      if (streak.life >= 1) streak = null;
    }
    raf = requestAnimationFrame(draw);
  }

  function start() {
    cancelAnimationFrame(raf);
    if (reduceMotion) draw(0);
    else raf = requestAnimationFrame(draw);
  }

  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { seed(); start(); }, 150);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) cancelAnimationFrame(raf);
    else start();
  });

  seed();
  start();
})();
