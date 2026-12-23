import { tr } from './idioma.js?v=1';
// El Personaje en 3D o en 2D que se puede girar, acercar y animar
import { baseLook, character, normalize, resolve, slots } from './appearance.js?v=24';
import { pose, mixPose } from './motion.js?v=4';
import { icon } from './icons.js?v=9';

const circle = (k, glyph, text) =>
  `<button type="button" class="viewport-btn" data-view="${k}" aria-label="${text}" title="${text}">${glyph}</button>`;
export function segments(el) {
  return {
    torso: el.querySelector('[data-torso]'),
    head: el.querySelector('[data-head]'),
    arms: Array.from(el.querySelectorAll('[data-arm]')),
    legs: Array.from(el.querySelectorAll('[data-leg]')),
  };
}
export function paint2({ torso, head, arms, legs }, p) {
  torso.setAttribute('transform', `translate(${p.side * 57} ${-p.lift * 52}) rotate(${-p.lean * 50} 110 165)`);
  head.setAttribute('transform', `rotate(${-p.head * 60} 110 109)`);
  for (const [i, sign] of ['L', 'R'].entries()) {
    const side = i * 2 - 1;
    const angle = -(p['arm' + sign] + p['elbow' + sign] * 0.58) * 57.3;
    arms[i].setAttribute(
      'transform',
      `rotate(${angle} 60 128) translate(0 ${p['swing' + sign] * 9})`,
    );
    legs[i].setAttribute(
      'transform',
      `translate(0 ${-p['lift' + sign] * 62}) rotate(${side * p['stride' + sign] * 17} 22 190)`,
    );
  }
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
export function preview(root, initial, onMode = () => {}, notify = () => {}, wheel = false) {
  let v = normalize(initial),
    rig = null,
    lost = false,
    opening = false,
    paused = still.matches,
    yaw = -0.34,
    zoom = 1,
    goal = 1,
    drag = null,
    spinning = false,
    from = null,
    nowPose = null,
    elapsed = 0,
    blending = 0,
    last = performance.now(),
    alive = true,
    frame = 0;
  root.innerHTML = `<div class="turntable"><div class="floor-halo"></div>
  <div class="flat-rig"></div><canvas tabindex="0" aria-label="${tr`Personaje 3D. Arrastra o usa las flechas para girarlo.`}"></canvas>
  <div class="view-top"><div class="switch-flat" role="group" aria-label="${tr`Vista`}"><button type="button" data-view="3">3D</button><button type="button" data-view="2">2D</button></div>
  ${circle('pause', icon('pause'), tr`Pausar animación`)}</div>
  <div class="view-tools">${circle('spin', icon('orbit'), tr`Giro automático`)}${circle('minus', '−', tr`Alejar`)}${circle('plus', '+', tr`Acercar`)}${circle('home', icon('resetView'), tr`Centrar`)}</div>
  <span class="view-instruction" aria-live="polite"></span></div>
  <div class="rig-row">
    <div class="switch-flat rig-body" role="group" aria-label="${tr`Tipo de cuerpo`}">
      <button type="button" data-view="rig-6" title="${tr`Cuerpo de seis piezas`}">R6</button>
      <button type="button" data-view="rig-15" title="${tr`Cuerpo articulado de quince piezas`}">R15</button>
    </div></div>`;
  const $ = (s) => root.querySelector(s),
    canvas = $('canvas'),
    flat = $('.flat-rig');
  const at = (k) => $('[data-view="' + k + '"]');
  let dirty = true,
    inView = true;
  const watch = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    dirty = true;
  });
  watch.observe(root);
  const rate = matchMedia('(pointer:coarse)').matches ? 30 : 60;
  let parts;
  function render(time) {
    if (!alive) return;
    if (!root.isConnected) {
      dispose();
      return;
    }
    frame = requestAnimationFrame(render);
    if (!dirty && (!inView || (paused && !spinning) || time - last < 1000 / rate - 1)) return;
    dirty = false;
    const dt = Math.max(0, Math.min(0.06, (time - last) / 1000));
    last = time;
    if (!paused) {
      elapsed += dt;
      blending += dt;
    }
    if (spinning) yaw += dt * 0.64;
    if (zoom !== goal) {
      const left = goal - zoom;
      zoom = still.matches || Math.abs(left) < 0.004 ? goal : zoom + left * Math.min(1, dt * 14);
      fitFlat();
      dirty = true;
    }
    nowPose = pose(v.motion, elapsed);
    if (from && blending < 0.25 && !paused) nowPose = mixPose(from, nowPose, blending * 4);
    if (rig && !lost) {
      try {
        rig.render(nowPose, yaw, zoom);
      } catch {
        fallback();
      }
    } else paint2(parts, nowPose);
  }
  function fitFlat() {
    flat.style.transformOrigin = zoom > 1 ? '50% 26%' : 'center';
    flat.style.transform = `scale(${zoom})`;
  }
  function zoomTo(value) {
    // En pausa el reloj esta parado: sin esto el primer cuadro da el salto entero
    if (zoom === goal) last = performance.now();
    goal = Math.min(1.85, Math.max(0.75, value));
    dirty = true;
  }
  function controls() {
    dirty = true;
    for (const dim of [2, 3]) at(dim).setAttribute('aria-pressed', v.dim === dim);
    at('spin').setAttribute('aria-pressed', spinning);
    for (const kind of [6, 15]) at('rig-' + kind).setAttribute('aria-pressed', v.rig === kind);
    at('spin').hidden = lost;
    canvas.setAttribute(
      'aria-label',
      wheel
        ? tr`Personaje R${v.rig} en ${v.dim}D. Arrastra o usa las flechas para girarlo; con la rueda o las teclas + y − lo acercas.`
        : tr`Personaje R${v.rig} en ${v.dim}D. Arrastra o usa las flechas para girarlo.`,
    );
    at('3').disabled = lost;
    at('pause').innerHTML = icon(paused ? 'play' : 'pause');
    at('pause').title = paused ? tr`Reproducir animación` : tr`Pausar animación`;
    at('pause').setAttribute('aria-label', at('pause').title);
    $('.view-instruction').removeAttribute('title');
    $('.view-instruction').dataset.error = String(lost);
    $('.view-instruction').textContent = lost
      ? tr`Vista básica · WebGL no disponible`
      : !rig
        ? tr`Preparando el Personaje…`
        : tr`Arrastra para girar`;
    canvas.hidden = !rig || lost;
    flat.hidden = !canvas.hidden;
    fitFlat();
  }
  function fallback() {
    if (!alive || lost) return;
    lost = true;
    v.dim = 2;
    spinning = false;
    controls();
    onMode(2, v.rig);
    notify(tr`El navegador no pudo iniciar WebGL. La vista básica muestra solo las prendas originales de Romevox.`);
  }
  async function load() {
    if (opening || lost || rig) return;
    opening = true;
    try {
      const { figure } = await import('./figure.js?v=27');
      if (!alive || !root.isConnected) return;
      rig = figure(
        canvas,
        () => {
          dirty = true;
        },
        (message) => {
          const note = $('.view-instruction');
          note.textContent = tr`Prenda no disponible`;
          note.title = message;
          notify(message);
        },
      );
      rig.update(resolve(v));
      controls();
    } catch {
      fallback();
    } finally {
      opening = false;
    }
  }
  function set(next) {
    const data = normalize(next);
    if (data.motion !== v.motion) {
      from = nowPose;
      blending = 0;
      elapsed = paused ? 1.25 : 0;
    }
    if (lost) data.dim = 2;
    const changed =
      JSON.stringify([v.bodyColors, v.tints, v.extraWear]) !==
        JSON.stringify([data.bodyColors, data.tints, data.extraWear]) ||
      Object.keys(baseLook).some((k) => !['motion', 'width', 'height'].includes(k) && v[k] !== data[k]) ||
      Object.keys(slots).some((slot) => v.custom?.[slot] !== data.custom?.[slot]);
    v = data;
    flat.innerHTML = character(v);
    parts = segments(flat);
    if (rig && !lost) {
      if (changed) rig.update(resolve(v));
      else rig.resize(v.width, v.height);
    }
    controls();
    load();
  }
  canvas.addEventListener('webglcontextlost', fallback);
  canvas.onpointerdown = (e) => {
    drag = { x: e.clientX, yaw };
    canvas.setPointerCapture(e.pointerId);
    spinning = false;
    controls();
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      yaw = drag.yaw + (e.clientX - drag.x) * 0.016;
      dirty = true;
    }
  };
  canvas.onpointerup = canvas.onlostpointercapture = () => {
    drag = null;
  };
  canvas.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      dirty = true;
      yaw += e.key === 'ArrowLeft' ? -0.22 : 0.22;
    }
    if (wheel && !e.ctrlKey && !e.metaKey && /^[-+=]$/.test(e.key)) {
      e.preventDefault();
      zoomTo(goal + (e.key === '-' ? -0.15 : 0.15));
    }
  };
  if (wheel)
    $('.turntable').addEventListener(
      'wheel',
      (e) => {
        if (!e.deltaY) return;
        e.preventDefault();
        // Firefox cuenta en lineas y el pellizco del panel tactil llega con Ctrl y numeros muy chicos
        const step = e.deltaY * (e.deltaMode ? 33 : e.ctrlKey ? 8 : 1);
        zoomTo(goal * Math.exp(-Math.max(-120, Math.min(120, step)) * 0.0014));
      },
      { passive: false },
    );
  root.onclick = (e) => {
    const k = e.target.closest('[data-view]')?.dataset.view;
    if (!k) return;
    if (/^(?:[23]|rig-(?:6|15))$/.test(k)) {
      const [property, value] = k.includes('-') ? k.split('-') : ['dim', k];
      set({ ...v, [property]: Number(value) });
      onMode(v.dim, v.rig, property);
      return;
    }
    if (k === 'pause') paused = !paused;
    if (k === 'spin') spinning = !spinning;
    if (k === 'plus' || k === 'minus')
      zoomTo(goal + (k === 'plus' ? 0.15 : -0.15));
    if (k === 'home') {
      yaw = -0.34;
      zoomTo(1);
      spinning = false;
    }
    controls();
  };
  function dispose() {
    alive = false;
    watch.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    canvas.removeEventListener('webglcontextlost', fallback);
    rig?.dispose();
    rig = null;
  }
  const resize = new ResizeObserver(() => {
    dirty = true;
  });
  resize.observe(root);
  set(v);
  render(last);
  return {
    set,
    dispose,
    reveal(item) {
      const portrait = ['hair', 'hairColor', 'face', 'glasses', 'cap'].includes(item.slot);
      const angle = portrait ? (item.slot === 'face' ? 0 : -0.18) : -0.34;
      yaw = item.slot === 'back' ? Math.PI + 0.48 : angle;
      spinning = false;
      const headroom = v.cap >= 7 || v.hair === 5;
      const closeUp = headroom
        ? 1.34
        : item.slot === 'cap'
          ? 1.36
          : item.slot === 'face'
            ? 1.78
            : 1.6;
      goal = zoom = portrait ? Math.max(1.12, closeUp - Math.max(0, v.height - 100) * 0.018) : 1;
      controls();
    },
    animate() {
      paused = false;
      controls();
    },
  };
}
