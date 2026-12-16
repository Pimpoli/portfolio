import { icon } from './icons.js';

const mappings = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'action',
  Enter: 'action',
};
const button = (id, ic, label) =>
  `<button data-player="${id}" title="${label}" aria-label="${label}" class="square">${icon(ic)}</button>`;
const buttons = () =>
  `<div class="actions">${button('pause', 'pause', 'Pausa') + button('reset', 'restart', 'Reiniciar') + button('audio', 'sound', 'Silenciar') + button('expand', 'expand', 'Pantalla completa')}</div>`;

export async function mount(main, g, current) {
  if (!/^[a-z0-9-]+$/.test(g.id)) throw Error('Id');
  const { create } = await import('./games/' + g.id + '.js');
  if (!current()) return;
  main.innerHTML = `<div class="hud"><a href="#juego/${g.id}" class="square" aria-label="Salir del juego">${icon('back')}</a><h1>${g.title}</h1>${buttons()}</div>
  <div class="stage"><canvas width="960" height="540" tabindex="0" aria-label="${g.title}. ${g.controls}"></canvas>${buttons()}</div>
  <p class="hint">${g.controls}</p>`;
  const canvas = main.querySelector('canvas'),
    c = canvas.getContext('2d', { alpha: false }),
    stage = canvas.parentElement;
  const life = new AbortController(),
    keys = new Set(),
    pointer = { held: false, x: 480, y: 270 };
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: life.signal });
  const memory = 'rg.best.' + g.id;
  let audio,
    muted = false,
    best = 0,
    game,
    mode,
    raf,
    previous = performance.now(),
    endTime,
    win;
  try {
    best = Number(localStorage.getItem(memory)) || 0;
    muted = localStorage.getItem('rg.muted') === 'yes';
  } catch {}
  function unlock() {
    if (muted || !window.AudioContext) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === 'suspended') audio.resume();
    } catch {}
  }
  function beep(hz = 650, span = 0.105, fall = 1.3) {
    if (!audio || muted) return;
    const amp = audio.createGain(),
      note = audio.createOscillator(),
      t = audio.currentTime;
    note.type = 'sine';
    note.frequency.setValueAtTime(hz, t);
    note.frequency.exponentialRampToValueAtTime(hz * fall, t + span);
    amp.gain.setValueAtTime(0.06, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + span);
    note.connect(amp).connect(audio.destination);
    note.start();
    note.stop(t + span);
  }
  const rect = (x, y, w, h, r, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const circle = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const text = (s, x, y, px = 24, color = '#fff', align = 'center') => {
    c.fillStyle = color;
    c.font = `700 ${px}px Outfit, sans-serif`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  };
  function sky(...colors) {
    const fill = c.createLinearGradient(0, 0, 0, 540);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = fill;
    c.fillRect(0, 0, 960, 540);
  }
  function coin(x, y, r = 15) {
    circle(x, y, r + 2, '#bc630f');
    circle(x, y - 2, r, '#ffe66c');
    circle(x, y - 2, r * 0.78, '#ff9f13');
    rect(x - r * 0.17, y - r * 0.56 - 2, r * 0.34, r * 1.12, 3, '#fff7ad');
  }
  function end(won = false) {
    if (mode === 'over') return;
    mode = 'over';
    win = won;
    endTime = performance.now();
    beep(won ? 390 : 320, 0.36, won ? 2 : 0.25);
    best = Math.max(best, Math.floor(game.score));
    try {
      localStorage.setItem(memory, best);
    } catch {}
  }
  const tools = { c, keys, pointer, beep, end, rect, circle, sky, text, coin };
  function reset() {
    keys.clear();
    pointer.held = false;
    mode = 'idle';
    game = create(tools);
    syncButtons();
    canvas.focus({ preventScroll: true });
  }
  function syncButtons() {
    function swap(id, ic, label) {
      for (const el of stage.parentElement.querySelectorAll('[data-player=' + id + ']')) {
        el.innerHTML = icon(ic);
        el.title = label;
        el.setAttribute('aria-label', label);
      }
    }
    if (mode === 'paused') swap('pause', 'play', 'Continuar');
    else swap('pause', 'pause', 'Pausa');
    swap('audio', muted ? 'mute' : 'sound', muted ? 'Activar sonido' : 'Silenciar');
    swap(
      'expand',
      'expand',
      document.fullscreenElement || stage.classList.contains('full')
        ? 'Salir de pantalla completa'
        : 'Pantalla completa'
    );
  }
  function pause() {
    if (mode === 'over') return;
    keys.clear();
    pointer.held = false;
    mode = mode === 'paused' ? 'running' : 'paused';
    syncButtons();
  }
  async function fullscreen() {
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (stage.classList.contains('full')) stage.classList.remove('full');
    else
      try {
        await stage.requestFullscreen();
      } catch {
        stage.classList.add('full');
      }
    syncButtons();
    canvas.focus({ preventScroll: true });
  }
  function input(key) {
    unlock();
    if (mode === 'over') {
      if (performance.now() - endTime > 400) reset();
      return;
    }
    if (mode === 'paused') {
      pause();
      return;
    }
    mode = 'running';
    game.input?.(key);
  }
  function locate(e) {
    const r = canvas.getBoundingClientRect(),
      s = Math.min(r.width / 960, r.height / 540);
    pointer.x = (e.clientX - r.left - r.width / 2) / s + 480;
    pointer.y = (e.clientY - r.top - r.height / 2) / s + 270;
  }
  on(canvas, 'pointerdown', (e) => {
    if (!e.isPrimary) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    locate(e);
    pointer.held = true;
    input('touch');
  });
  on(canvas, 'pointermove', (e) => {
    if (pointer.held && e.isPrimary) locate(e);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    on(canvas, event, (e) => {
      if (e.isPrimary) pointer.held = false;
    });
  on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input')) return;
    if (e.target.closest('a,button') && ['Space', 'Enter'].includes(e.code)) return;
    const key = mappings[e.code];
    if (!key && !['KeyP', 'Escape', 'KeyR', 'KeyF'].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (key) {
      keys.add(key);
      input(key);
    } else if (e.code === 'KeyR') reset();
    else if (e.code === 'KeyF') fullscreen();
    else if (e.code === 'Escape' && stage.classList.contains('full')) {
      stage.classList.remove('full');
      syncButtons();
    } else pause();
  });
  on(window, 'keyup', (e) => keys.delete(mappings[e.code]));
  on(window, 'blur', () => {
    if (mode === 'running') pause();
  });
  on(document, 'visibilitychange', () => {
    if (document.hidden && mode === 'running') pause();
  });
  on(document, 'fullscreenchange', syncButtons);
  on(main, 'click', (e) => {
    const btn = e.target.closest('[data-player]');
    if (!btn) return;
    switch (btn.dataset.player) {
      case 'audio':
        muted = !muted;
        if (!muted) {
          unlock();
          beep();
        }
        try {
          localStorage.setItem('rg.muted', muted ? 'yes' : 'no');
        } catch {}
        syncButtons();
        break;
      case 'reset':
        reset();
        break;
      case 'pause':
        pause();
        break;
      case 'expand':
        fullscreen();
        break;
    }
    canvas.focus({ preventScroll: true });
  });
  function render(t) {
    let dt = Math.min((t - previous) / 1000, 0.06);
    previous = t;
    if (mode === 'running') {
      while (dt > 0 && mode === 'running') {
        const step = Math.min(dt, 1 / 100);
        game.step?.(step);
        dt -= step;
      }
    }
    c.save();
    game.draw(t / 1000);
    c.restore();
    const score = Math.floor(game.score);
    rect(17, 16, game.info ? 390 : 283, 42, 15, '#081629dc');
    text('★  ' + score, 34, 38, 23, '#ffca58', 'left');
    text('Récord  ' + Math.max(best, score), 161, 38, 18, '#f2f4ff', 'left');
    if (game.info) text(game.info, 302, 38, 17, '#e8efff', 'left');
    if (mode === 'idle' && game.tip) {
      const w = Math.max(254, Math.min(620, game.tip.length * 11 + 42));
      rect(480 - w / 2, 467, w, 48, 20, '#091527ea');
      text(game.tip, 480, 492, 22);
    }
    if (mode === 'paused' || mode === 'over') {
      rect(0, 0, 960, 540, 0, '#020912a8');
      rect(224, 137, 512, 264, 28, '#111b2df5');
      text(mode === 'paused' ? 'Pausa' : win ? '¡Lo lograste!' : 'Fin de partida', 480, 202, 46);
      text('Puntos  ' + score + '    ·    Récord  ' + best, 480, 265, 24, '#d3e0f2');
      rect(328, 310, 304, 58, 15, '#ffb438');
      text(mode === 'paused' ? 'Continuar' : 'Volver a jugar', 480, 339, 24, '#201707');
    }
    raf = requestAnimationFrame(render);
  }
  reset();
  raf = requestAnimationFrame(render);
  return () => {
    life.abort();
    cancelAnimationFrame(raf);
    audio?.close();
    if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {});
  };
}
