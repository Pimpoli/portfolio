import { escapeHtml as esc } from './accounts.js?v=3';
import { icon } from './icons.js?v=7';
import { character, baseLook, items } from './appearance.js?v=5';

const labels = {
  time: 'Tus juegos más jugados',
  profiles: 'Herramientas de perfil',
  genre: 'Búsqueda avanzada de géneros',
  trades: 'Panel de intercambios',
  servers: 'Filtros y salas recientes',
  search: 'Búsqueda rápida de artículos',
  quick: 'Jugar desde una tarjeta',
  live: 'Actualizar votos y jugadores en directo',
};
export function readLocal(key) {
  try {
    const value = JSON.parse(localStorage.getItem('rome.pro.' + key));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}
export function storeLocal(key, value) {
  try {
    localStorage.setItem('rome.pro.' + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
export const proEnabled = (k) => readLocal('options')[k] !== false;
export const proMark = '<span class="pro-mark" aria-label="ROME Pro"><img src="./rome.svg" alt=""></span>';
const line = (name, enabled) =>
  `<label class="cfg-row"><span>${labels[name]}</span><input type="checkbox" data-feature="${name}" role="switch" ${enabled ? 'checked' : ''}></label>`;

const themes = {
  rome: ['Órbita', 252, 54, 22],
  marea: ['Marea', 193, 68, 20],
  noche: ['Noche', 228, 33, 15],
  ambar: ['Atardecer', 16, 51, 23],
  bosque: ['Bosque', 152, 48, 17],
  galaxia: ['Galaxia', 302, 54, 20],
};
function safeColors(v) {
  const [h, s, l] = v || [];
  return [h, s, l].every(Number.isInteger) && h >= 0 && h <= 359 && s >= 0 && s <= 90 && l >= 10 && l <= 30
    ? [h, s, l]
    : themes.rome.slice(1);
}
function colorize(values, style = 'rayos') {
  const [h, s, l] = safeColors(values);
  const root = document.documentElement;
  root.style.setProperty('--pro-header', `hsl(${h} ${s}% ${l}%)`);
  root.style.setProperty('--pro-sidebar', `hsl(${h} ${s * 0.8}% ${l * 0.76}%)`);
  root.style.setProperty('--pro-glint', `hsl(${h} ${s}% ${l + 19}% / .38)`);
  root.dataset.proSkin = ['rayos', 'liso', 'estrellas'].includes(style) ? style : 'rayos';
}
export function initPro() {
  const v = readLocal('skin');
  colorize(Array.isArray(v.colors) ? v.colors : [], v.pattern);
  document.documentElement.toggleAttribute('data-slow-links', !proEnabled('quick'));
}
export function themePage({ main, hash, toast }) {
  const saved = readLocal('skin');
  const parts = /^(\d{1,3})-(\d\d?)-(\d\d)-(rayos|liso|estrellas)$/.exec(hash || '');
  const colors = safeColors(
    parts ? parts.slice(1, 4).map(Number) : Array.isArray(saved.colors) ? saved.colors : [],
  );
  const pattern = (parts ? parts[4] : saved.pattern) || 'rayos';
  main.innerHTML = `<section class="rp-settings cfg"><h1>${proMark} Temas</h1><p>${parts ? 'Vista previa de un tema compartido. Guárdalo para usarlo en este navegador.' : 'Personaliza la cabecera y el menú de ROME Games.'}</p>
 <div class="rp-samples">${Object.entries(themes)
   .map(
     ([k, [title, h, s, l]]) =>
       `<button data-skin="${k}" style="--sample:hsl(${h} ${s}% ${l}%)"><span></span>${title}</button>`,
   )
   .join('')}</div>
 <h2>Personalizar tema</h2>
 ${['Tono', 'Saturación', 'Luminosidad'].map((label, i) => `<label class="cfg-row">${label}<input type="range" min="${i === 2 ? 10 : 0}" max="${[359, 90, 30][i]}" value="${colors[i]}"><output>${colors[i]}</output></label>`).join('')}
 <label class="cfg-row">Fondo<select>${[
   ['rayos', 'Rayos'],
   ['liso', 'Liso'],
   ['estrellas', 'Estrellas'],
 ]
   .map(([k, n]) => `<option value="${k}" ${k === pattern ? 'selected' : ''}>${n}</option>`)
   .join('')}</select></label>
 <div class="cluster"><button class="btn primary" data-save>Guardar tema</button><button data-copy>Compartir tema</button><button data-reset>Restablecer</button><a href="#pro">Ajustes de ROME Pro</a></div></section>`;
  const root = main.querySelector('.rp-settings'),
    sliders = [...root.querySelectorAll('input')],
    select = root.querySelector('select');
  function paint() {
    sliders.forEach((el, i) => {
      colors[i] = Number(el.value);
      el.nextElementSibling.textContent = el.value;
    });
    colorize(colors, select.value);
  }
  root.oninput = paint;
  root.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.skin || b.hasAttribute('data-reset')) {
      themes[b.dataset.skin || 'rome'].slice(1).forEach((v, i) => (sliders[i].value = v));
      if (!b.dataset.skin) select.value = 'rayos';
      paint();
    }
    if (b.hasAttribute('data-save') || b.hasAttribute('data-reset'))
      toast(
        storeLocal('skin', { colors, pattern: select.value })
          ? 'Tema guardado'
          : 'El navegador no permite guardar el tema',
      );
    if (b.hasAttribute('data-copy')) {
      const url = new URL('#temas/' + colors.join('-') + '-' + select.value, location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        toast('Enlace del tema copiado');
      } catch {
        let el = root.querySelector('input[readonly]');
        if (!el) {
          el = document.createElement('input');
          el.readOnly = true;
          root.append(el);
        }
        el.value = url;
        el.select();
      }
    }
  };
  paint();
}
export function optionsPage({ main, toast, me }) {
  const cfg = readLocal('options');
  main.innerHTML = `<section class="rp-settings cfg"><h1>${proMark} ROME Pro</h1>
 <p>Funciones incluidas en ROME. Estos ajustes se guardan en tu navegador.</p>
 <a href="#temas" class="cfg-go">Temas <span>›</span></a>
 <a href="#avatar/sandbox" class="cfg-go">Sandbox de avatar <span>›</span></a>
 <h2>Herramientas</h2>
 ${Object.keys(labels)
   .map((k) => line(k, cfg[k] !== false))
   .join('')}
 <p>El tiempo de juego se guarda en este navegador por cuenta, durante 90 días. Solo contamos el tiempo en el que el juego está cargado y la pestaña está visible.</p>
 <button data-del-time>Borrar mis tiempos en este navegador</button></section>`;
  const root = main.querySelector('.rp-settings');
  root.onchange = (e) => {
    const k = e.target.dataset.feature;
    if (!Object.hasOwn(labels, k)) return;
    cfg[k] = e.target.checked;
    if (storeLocal('options', cfg)) initPro();
    else {
      e.target.checked = !e.target.checked;
      toast('No se guardó el cambio');
    }
  };
  root.querySelector('[data-del-time]').onclick = (e) => {
    if (!e.target.dataset.confirm) {
      e.target.dataset.confirm = 'yes';
      e.target.textContent = 'Confirmar borrado de tiempos';
      return;
    }
    if (storeLocal(timeKey(me), {})) toast('Historial de tiempo borrado');
    e.target.disabled = true;
  };
}
const timeKey = (me) => 'time.' + (me?.id || 'guest');
const day = () => Math.floor(Date.now() / 86400000);
export function startClock(game, me) {
  if (!proEnabled('time')) return () => {};
  const key = timeKey(me);
  let stamp = performance.now(),
    visible = !document.hidden;
  function tick() {
    const t = performance.now(),
      elapsed = Math.max(0, Math.min(t - stamp, 15000));
    stamp = t;
    if (visible && elapsed >= 1 && proEnabled('time')) {
      const all = readLocal(key),
        date = day();
      for (const d of Object.keys(all)) if (Number(d) <= date - 90 || Number(d) > date) delete all[d];
      const values = all[date] && typeof all[date] === 'object' ? all[date] : {};
      values[game.id] = Math.min(86400000, (Number(values[game.id]) || 0) + Math.round(elapsed));
      all[date] = values;
      storeLocal(key, all);
    }
    visible = !document.hidden;
  }
  const id = setInterval(tick, 10000);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('pagehide', tick);
  return () => {
    tick();
    clearInterval(id);
    document.removeEventListener('visibilitychange', tick);
    window.removeEventListener('pagehide', tick);
  };
}
function totalTime(all, g, days) {
  return Object.entries(all).reduce(
    (sum, [d, v]) =>
      Number(d) <= day() && Number(d) > day() - days ? sum + Math.max(0, Number(v?.[g.id]) || 0) : sum,
    0,
  );
}
function duration(ms) {
  if (!ms) return '0 min';
  const minutes = Math.floor(ms / 60000);
  if (!minutes) return Math.max(1, Math.floor(ms / 1000)) + ' s';
  return (minutes >= 60 ? Math.floor(minutes / 60) + ' h ' : '') + (minutes % 60) + ' min';
}
export function playtime(root, games, me, only) {
  if (!root || !proEnabled('time')) return;
  const key = only ? 'gameRange' : 'homeRange';
  const ranges = [
    [1, 'Último día'],
    [7, 'Últimos 7 días'],
    [30, 'Últimos 30 días'],
    [90, 'Últimos 90 días'],
  ];
  const saved = readLocal('ranges');
  let days = ranges.find(([d]) => saved[key] === d)?.[0] || (only ? 1 : 30),
    offset = 0;
  const all = readLocal(timeKey(me));
  root.innerHTML = `<div class="rp-time-head">${only ? 'Jugado ' + icon('clock') : proMark + '<strong>Tus más jugados</strong>'}
 ${only ? '<span class="rp-duration"></span>' : ''}
 <select aria-label="Periodo de juego">${ranges.map(([n, label]) => `<option value="${n}" ${days === n ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
 ${only ? '' : '<div class="rp-carousel"><button data-step="-1" aria-label="Anteriores">‹</button><div class="rp-plays"></div><button data-step="1" aria-label="Siguientes">›</button></div>'}`;
  function render() {
    if (only) {
      root.querySelector('.rp-duration').textContent = duration(totalTime(all, only, days));
      return;
    }
    const ranking = games
      .map((g) => ({ g, ms: totalTime(all, g, days) }))
      .filter((i) => i.ms > 0)
      .sort((a, b) => b.ms - a.ms);
    const track = root.querySelector('.rp-plays');
    track.innerHTML =
      ranking
        .slice(offset, offset + 4)
        .map(
          ({ g, ms }) =>
            `<a href="#juego/${g.gameId || g.id}" title="${esc(g.title)}"><img src="${g.icon || g.cover}" alt="${esc(g.title)}"><small>${duration(ms)}</small></a>`,
        )
        .join('') ||
      (!me
        ? '<button class="rp-verify" data-act="account">Iniciar sesión en ROME</button>'
        : '<a class="rp-verify" href="#descubrir">Explorar juegos</a>');
    for (const b of root.querySelectorAll('[data-step]'))
      b.disabled = b.dataset.step === '1' ? offset + 4 >= ranking.length : offset <= 0;
  }
  root.querySelector('select').onchange = (e) => {
    days = Number(e.target.value);
    offset = 0;
    storeLocal('ranges', { ...readLocal('ranges'), [key]: days });
    render();
  };
  for (const b of root.querySelectorAll('[data-step]'))
    b.onclick = () => {
      offset += Number(b.dataset.step) * 4;
      render();
    };
  render();
}

export function inventoryPrice(me) {
  return items.filter((i) => i.price > 0 && me?.owned?.includes(i.sku)).reduce((sum, i) => sum + i.price, 0);
}
export function bindChrome({ get }) {
  const el = document.querySelector('#rp-gift');
  const santa = {
    ...baseLook,
    hat: 0,
    face: 11,
    hair: 6,
    cap: 7,
    jacket: 7,
    back: 6,
    accent: 4,
    style: 0,
    rig: 15,
  };
  el.innerHTML = `<small>ROME Games</small><strong>¡Fiesta de<br>regalos!</strong><span>${character(santa, true)}${character({ ...santa, face: 4, hair: 3, cap: 9, suit: 4 }, true)}${character({ ...santa, cap: 8, face: 0, hair: 1 }, true)}</span>`;
  const b = document.querySelector('#rp-toggle'),
    m = document.querySelector('#rp-tools');
  function toggle(open) {
    m.hidden = !open;
    b.setAttribute('aria-expanded', String(open));
    if (open)
      m.querySelector('[data-user]').textContent = get().social.profile?.handle
        ? '@' + get().social.profile.handle
        : 'Invitado';
  }
  document.addEventListener('click', (e) => {
    if (b.contains(e.target)) toggle(m.hidden);
    else if (!m.hidden) toggle(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !m.hidden) {
      toggle(false);
      b.focus();
    }
  });
  window.addEventListener('hashchange', () => toggle(false));
}
export function pressPage(main, games) {
  main.innerHTML = `<section class="rp-press cfg"><h1>Sala de prensa</h1><h2>Novedades de ROME Games</h2>
 ${games
   .slice()
   .sort((a, b) => b.updated.localeCompare(a.updated))
   .map(
     (g) =>
       `<a class="rp-news" href="#juego/${g.gameId || g.id}"><img src="${g.cover}" alt=""><div><small>${esc(g.updated)} · Versión ${g.version}</small><h2>${esc(g.title)}</h2><p>${esc(g.notes || g.summary)}</p></div></a>`,
   )
   .join('')}
 <a class="cfg-go" href="#creador/rocket-meteor">Rocket Meteor <span>›</span></a><a class="cfg-go" href="../ROME-Studio/">ROME Studio <span>›</span></a></section>`;
}
export function quickItems(q) {
  if (!proEnabled('search')) return '';
  const match = q
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return items
    .filter((i) => {
      const n = i.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return (
        n.includes(match) ||
        n
          .split(/\s+/)
          .map((x) => x[0])
          .join('') === match
      );
    })
    .slice(0, 3)
    .map(
      (i) =>
        `<a href="#mercado/${encodeURIComponent(i.sku)}">${icon('inventory')}<span>${esc(i.name)}</span><small>${i.price === null ? 'Premio' : i.price ? i.price + ' ★' : 'Gratis'}</small></a>`,
    )
    .join('');
}
export function genreTools(root, games, { slug, genres, sortBy, search, active }) {
  if (!root) return;
  const all = [...new Set(games.map((g) => g.genre))];
  const opt = (v, k) => `<option value="${esc(v)}">${esc(k)}</option>`;
  root.innerHTML = `<div>${proMark} Búsqueda por género de ROME Pro</div>
 <div><select aria-label="Género avanzado"><option value="">Todos los géneros</option>${all.map((g) => opt(genres[g] || '', g)).join('')}</select>
 <select aria-label="Subgénero"></select><select aria-label="Clasificación"><option value="activos">Más jugadores</option><option value="tendencia">Más visitas</option><option value="votos">Más me gusta</option><option value="nuevos">Más recientes</option><option value="peso">Más ligeros</option></select>
 <button type="button">Buscar</button></div>`;
  const [genre, sub, order] = root.querySelectorAll('select');
  genre.value = slug;
  function options() {
    sub.disabled = !genre.value;
    sub.innerHTML =
      opt('', sub.disabled ? 'Elige un género' : 'Todos los subgéneros') +
      [...new Set(games.filter((g) => genres[g.genre] === genre.value).map((g) => g.subgenre))]
        .map((g) => opt(g, g))
        .join('');
  }
  options();
  if (active) sub.value = active;
  genre.onchange = options;
  if (Array.from(order.options).some((o) => o.value === sortBy)) order.value = sortBy;
  root.querySelector('button').onclick = () => search(genre.value, sub.value, order.value);
}
