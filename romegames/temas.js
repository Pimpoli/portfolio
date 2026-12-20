import { landscape } from './escenas.js?v=1';
import { icon } from './icons.js?v=8';

const themes = {
  rome: ['Órbita', 252, 54, 22],
  marea: ['Marea', 193, 68, 20],
  noche: ['Noche', 228, 33, 15],
  ambar: ['Atardecer', 16, 51, 23],
  bosque: ['Bosque', 152, 48, 17],
  galaxia: ['Galaxia', 302, 54, 20],
};
const styles = { paisaje: 'Paisaje', rayos: 'Rayos', estrellas: 'Estrellas', liso: 'Liso' };
const ids = Object.keys(themes);
const key = 'rome.pro.skin';
const defaults = (scene) => ({ scene, colors: themes[scene].slice(1), pattern: 'paisaje' });
function normalize(value) {
  const [h, s, l] = Array.isArray(value?.colors) ? value.colors : [];
  const colors =
    [h, s, l].every(Number.isInteger) && h >= 0 && h <= 359 && s >= 0 && s <= 90 && l >= 10 && l <= 30
      ? [h, s, l]
      : themes.rome.slice(1);
  const scene = ids.includes(value?.scene)
    ? value.scene
    : ids.find((k) => themes[k].slice(1).join() === colors.join()) || 'rome';
  const pattern =
    typeof value?.pattern === 'string' && Object.hasOwn(styles, value.pattern) ? value.pattern : 'rayos';
  return { scene, colors, pattern };
}
function savedTheme() {
  try {
    return normalize(JSON.parse(localStorage.getItem(key)));
  } catch {
    return normalize();
  }
}
export function applySkin(value) {
  const {
    colors: [h, s, l],
    scene,
    pattern,
  } = normalize(value);
  const root = document.documentElement;
  const [, h0, s0, l0] = themes[scene];
  root.style.setProperty('--pro-header', `hsl(${h} ${s}% ${l}%)`);
  root.style.setProperty('--pro-sidebar', `hsl(${h} ${s * 0.8}% ${l * 0.76}%)`);
  root.style.setProperty('--pro-glint', `hsl(${h} ${s}% ${l + 19}% / .38)`);
  root.style.setProperty(
    '--scene-filter',
    `hue-rotate(${h - h0}deg) saturate(${s / s0}) brightness(${l / l0})`,
  );
  if (pattern === 'paisaje') root.style.setProperty('--scene-art', `url("${landscape(scene)}")`);
  else root.style.removeProperty('--scene-art');
  root.dataset.proSkin = pattern;
}
export function themePage({ main, hash, toast, dialog }) {
  const parts = /^(\d{1,3})-(\d\d?)-(\d\d)-(rayos|liso|estrellas|paisaje)(?:-([a-z]{1,8}))?$/.exec(hash || '');
  const saved = savedTheme();
  let draft = parts
    ? normalize({ colors: parts.slice(1, 4).map(Number), pattern: parts[4], scene: parts[5] })
    : saved;
  const button = (action, label, symbol, show = false) =>
    `<button type="button" data-theme-action="${action}" title="${label}" aria-label="${label}">${icon(symbol)}${show ? label : ''}</button>`;
  main.innerHTML = `<section class="theme-studio">
 <div class="ts-heading"><div><h1>Temas</h1><p>${parts ? 'Estás viendo un tema compartido. Guárdalo para usarlo en este navegador.' : 'Personaliza la cabecera y el menú de ROME Games.'}</p></div>
 <div class="ts-actions">${button('share', 'Compartir', 'share', true)}${button('save', 'Guardar tema', 'check', true)}</div></div>
 <div class="ts-editor">
 <div class="ts-scene">
 <img alt="" class="ts-cover">
 <div class="ts-top"><span><i></i>Vista previa</span>${button('expand', 'Ampliar paisaje', 'expand')}</div>
 <div class="ts-bottom"><div><h2 aria-live="polite"></h2><div class="ts-swatches" aria-hidden="true">${[0, 1, 2, 3, 4].map(() => '<i></i>').join('')}</div></div>
 <div class="ts-actions">${button('prev', 'Tema anterior', 'prev')}${button('next', 'Tema siguiente', 'next')}</div></div>
 </div>
 <div class="ts-panel">
 <div class="ts-heading"><h2>Personalizar</h2>${button('reset', 'Restablecer', 'resetView', true)}</div>
 ${['Tono', 'Saturación', 'Luminosidad']
   .map(
     (
       label,
       i,
     ) => `<div class="ts-control"><label for="ts-slider-${i}">${label}</label><output for="ts-slider-${i}"></output>
 <input type="range" min="${i === 2 ? 10 : 0}" max="${[359, 90, 30][i]}" id="ts-slider-${i}"></div>`,
   )
   .join('')}
 <h3>Fondo</h3>
 <div class="ts-patterns">${Object.entries(styles)
   .map(([pattern, label]) => `<button type="button" data-pattern="${pattern}"><span></span>${label}</button>`)
   .join('')}</div>
 </div></div>
 <div class="ts-heading ts-collection"><h2>Colección de temas</h2>${button('mix', 'Sorpréndeme', 'dice', true)}</div>
 <div class="ts-cards">${ids.map((k) => `<button type="button" data-theme="${k}"><span><img alt="" width="320" height="180" src="${landscape(k)}"><i>${icon('check')}</i></span>${themes[k][0]}</button>`).join('')}</div>
 </section>`;
  const root = main.querySelector('.theme-studio');
  const sliders = [...root.querySelectorAll('input')];
  const cover = root.querySelector('.ts-cover');
  function paint() {
    applySkin(draft);
    const { scene, colors, pattern } = draft;
    const [h, s, l] = colors;
    if (cover.dataset.id !== scene) {
      cover.dataset.id = scene;
      cover.src = landscape(scene);
      root.querySelector('h2').textContent = themes[scene][0];
      root.style.setProperty('--ts-art', `url("${cover.src}")`);
    }
    root.style.setProperty('--ts-h', h);
    root.style.setProperty('--ts-s', s + '%');
    sliders.forEach((slider, i) => {
      const label = colors[i] + (i === 0 ? '°' : '%');
      slider.value = colors[i];
      slider.setAttribute('aria-valuetext', label);
      slider.previousElementSibling.value = label;
    });
    root
      .querySelectorAll('.ts-swatches i')
      .forEach(
        (el, i) => (el.style.background = `hsl(${h + i * 4} ${Math.min(96, s + i * 6)}% ${l + 14 * i}%)`),
      );
    root
      .querySelectorAll('[data-theme]')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.theme === scene));
    root
      .querySelectorAll('[data-pattern]')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.pattern === pattern));
  }
  function select(id) {
    draft = defaults(id);
    paint();
  }
  root.addEventListener('input', (e) => {
    const i = sliders.indexOf(e.target);
    if (i < 0) return;
    draft.colors[i] = e.target.valueAsNumber;
    paint();
  });
  root.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.theme) return select(b.dataset.theme);
    if (b.dataset.pattern) {
      draft.pattern = b.dataset.pattern;
      paint();
      return;
    }
    const action = b.dataset.themeAction;
    if (['next', 'prev', 'mix'].includes(action)) {
      const step =
        action === 'mix' ? 1 + Math.floor(Math.random() * (ids.length - 1)) : action === 'next' ? 1 : -1;
      select(ids[(ids.indexOf(draft.scene) + step + ids.length) % ids.length]);
    } else if (action === 'reset') {
      draft = normalize();
      paint();
    } else if (action === 'save') {
      try {
        localStorage.setItem(key, JSON.stringify(draft));
      } catch {
        toast('Activa el almacenamiento para guardar el tema.');
        return;
      }
      if (parts) history.replaceState(history.state, '', '#temas');
      root.querySelector('.ts-heading p').textContent = 'Tema guardado en este navegador.';
      toast('Tema guardado');
    } else if (action === 'share') {
      const url = new URL(
        '#temas/' + [...draft.colors, draft.pattern, draft.scene].join('-'),
        location.origin + location.pathname,
      ).href;
      try {
        await navigator.clipboard.writeText(url);
        toast('Enlace del tema copiado');
      } catch {
        if (!root.isConnected) return;
        dialog('Compartir tema', '<input id="ts-url" aria-label="Enlace del tema" readonly>');
        const input = document.getElementById('ts-url');
        input.value = url;
        input.select();
      }
    } else if (action === 'expand') {
      dialog(
        themes[draft.scene][0],
        `<img alt="${themes[draft.scene][0]}" class="ts-zoom" src="${cover.src}">`,
      );
    }
  });
  paint();
}
