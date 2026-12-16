// js/stats.js — Totales de la lista completa, incluidas las tarjetas contraídas.
(function () {
  'use strict';

  const cards = document.querySelectorAll('.stat-card');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames = new WeakMap();

  function paint(el, animate = false) {
    if (!el.hasAttribute('data-target')) return;
    cancelAnimationFrame(frames.get(el));
    const target = Number(el.dataset.target);
    const fmt = new Intl.NumberFormat(document.documentElement.lang || 'en');
    const format = n => (target >= 100000 ? window.U.compact(n) : fmt.format(n)) + (el.dataset.suffix || '');
    if (el.dataset.stat) el.title = fmt.format(target);
    if (!animate || reduceMotion || !target) {
      el.textContent = format(target);
      return;
    }
    const start = performance.now();
    function tick(now) {
      const p = Math.min(Math.max((now - start) / 1400, 0), 1);
      el.textContent = format(Math.round((1 - (1 - p) ** 3) * target));
      if (p < 1) frames.set(el, requestAnimationFrame(tick));
    }
    frames.set(el, requestAnimationFrame(tick));
  }

  function setStat(key, value) {
    const el = document.querySelector('[data-stat="' + key + '"]');
    if (!el) return;
    if (value === null) {
      cancelAnimationFrame(frames.get(el));
      delete el.dataset.target;
      el.removeAttribute('title');
      el.textContent = '—';
      return;
    }
    if (el.dataset.target === String(value)) return;
    const first = !el.hasAttribute('data-target');
    el.dataset.target = value;
    const card = el.classList.contains('stat-number');
    if (!card || el.dataset.visible) paint(el, card && first);
  }

  document.addEventListener('gamesLoaded', ({ detail: games }) => {
    setStat('games', games.length);
    for (const key of ['visits', 'playing', 'favorites', 'upVotes']) {
      // Una suma parcial da una cifra engañosa cuando falta información de un juego.
      const complete = games.every(g => Number.isFinite(g[key]));
      setStat(key, complete ? games.reduce((sum, g) => sum + g[key], 0) : null);
    }
  });
  window.Roblox.groupMembers().then(value => setStat('members', value));
  document.addEventListener('languageLoaded', () => {
    document.querySelectorAll('[data-stat][data-target]').forEach(el => {
      if (el.dataset.visible || !el.classList.contains('stat-number')) paint(el);
    });
  });

  function show(card) {
    const el = card.querySelector('.stat-number');
    if (!el) return;
    el.dataset.visible = 'true';
    paint(el, true);
  }
  if (!('IntersectionObserver' in window)) {
    cards.forEach(show);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      show(entry.target);
    }
  }, { threshold: 0.3 });
  cards.forEach(card => observer.observe(card));
})();
