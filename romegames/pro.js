import { region, tr } from './idioma.js?v=1';
import {applySkin} from './temas.js?v=26';
import { escapeHtml as esc } from './accounts.js?v=27';
import { icon } from './icons.js?v=9';
import { character, baseLook, items } from './appearance.js?v=24';
import { imagen } from './imagen.js?v=3';

const labels = {
  time: tr`Registrar y mostrar mi tiempo de juego`,
  profiles: tr`Herramientas de perfil`,
  genre: tr`Búsqueda avanzada de géneros`,
  trades: tr`Panel de intercambios`,
  servers: tr`Filtros y salas recientes`,
  search: tr`Búsqueda rápida de artículos`,
  quick: tr`Jugar desde una tarjeta`,
  live: tr`Actualizar votos y jugadores en directo`,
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
const line = (name, enabled) =>
  `<label class="cfg-row"><span>${labels[name]}</span><input type="checkbox" data-feature="${name}" role="switch" ${enabled ? 'checked' : ''}></label>`;

export function initPro() {
  applySkin(readLocal('skin'));
  document.documentElement.toggleAttribute('data-slow-links', !proEnabled('quick'));
}
export function optionsPage({ main, toast, me }) {
  const cfg = readLocal('options');
  main.innerHTML = `<section class="rp-settings cfg"><h1>${tr`Herramientas`}</h1>
 <p>${tr`Elige las funciones que quieres usar en este navegador.`}</p>
 <a href="#temas" class="cfg-go">${tr`Temas`} <span>›</span></a>
 <a href="#avatar/sandbox" class="cfg-go">${tr`Sandbox de Personaje`} <span>›</span></a>
 <h2>${tr`Opciones del navegador`}</h2>
 ${Object.keys(labels)
   .map((k) => line(k, cfg[k] !== false))
   .join('')}
 <p>${tr`Este navegador guarda el total por cuenta y el detalle de los últimos 90 días. Solo cuenta cuando el juego está cargado y la pestaña está visible. Borrar estos datos no elimina el tiempo registrado en tu cuenta para las Stars.`}</p>
 <button data-del-time>${tr`Borrar mis tiempos en este navegador`}</button></section>`;
  const root = main.querySelector('.rp-settings');
  root.onchange = (e) => {
    const k = e.target.dataset.feature;
    if (!Object.hasOwn(labels, k)) return;
    cfg[k] = e.target.checked;
    if (storeLocal('options', cfg)) initPro();
    else {
      e.target.checked = !e.target.checked;
      toast(tr`No se guardó el cambio`);
    }
  };
  root.querySelector('[data-del-time]').onclick = (e) => {
    if (!e.target.dataset.confirm) {
      e.target.dataset.confirm = 'yes';
      e.target.textContent = tr`Confirmar borrado de tiempos`;
      return;
    }
    if (!storeLocal(timeKey(me), {})) return toast(tr`No se pudo borrar el historial de este navegador`);
    toast(tr`Tiempo de juego borrado de este navegador`);
    e.target.disabled = true;
  };
}
const timeKey = (me) => 'time.' + (me?.id ?? 'guest');
const dayMs = 86400000;
const validTime = (ms) => Number.isFinite(ms) && ms > 0 ? ms : 0;
function addDay(totals, values) {
  for (const [id, ms] of Object.entries(values)) {
    const elapsed = Math.min(dayMs, validTime(ms));
    if (elapsed) totals[id] = validTime(totals[id]) + elapsed;
  }
}
function timeHistory(key, gameId, elapsed = 0) {
  const today = Math.floor(Date.now() / dayMs);
  const all = readLocal(key);
  let changed = false;
  if (!all.archive || typeof all.archive !== 'object' || Array.isArray(all.archive)) delete all.archive;
  // Solo archivamos días que ya no forman parte del desglose. El traslado y
  // el borrado se guardan juntos, también al abrir un historial antiguo.
  for (const [keyDay, values] of Object.entries(all)) {
    if (keyDay === 'archive') continue;
    const d = Number(keyDay);
    if (Number.isInteger(d) && d >= 0 && d <= today && values && typeof values === 'object' && !Array.isArray(values)) {
      if (d > today - 90) continue;
      addDay(all.archive ??= {}, values);
    }
    delete all[keyDay];
    changed = true;
  }
  if (elapsed > 0) {
    const values = (all[today] ??= {});
    values[gameId] = Math.min(dayMs, validTime(values[gameId]) + elapsed);
    changed = true;
  }
  if (changed) storeLocal(key, all);
  return { today, all };
}
export function startClock(game, me) {
  if (!proEnabled('time')) return () => {};
  const key = timeKey(me);
  let stopped = false, stamp = performance.now(),
    visible = !document.hidden;
  function tick() {
    const t = performance.now(),
      elapsed = Math.max(0, Math.min(t - stamp, 15000));
    stamp = t;
    if (visible && elapsed >= 1 && proEnabled('time')) timeHistory(key, game.id, Math.round(elapsed));
    visible = !document.hidden;
  }
  const id = setInterval(tick, 10000);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('pagehide', tick);
  return () => {
    if (stopped) return;
    stopped = true;
    tick();
    clearInterval(id);
    document.removeEventListener('visibilitychange', tick);
    window.removeEventListener('pagehide', tick);
  };
}
function localTimes({ today, all }, days) {
  const times = days ? {} : { ...all.archive };
  for (const [d, values] of Object.entries(all)) {
    if (d !== 'archive' && (!days || Number(d) > today - days)) addDay(times, values);
  }
  return times;
}
function duration(ms) {
  if (!ms) return tr`0 min`;
  const minutes = Math.floor(ms / 60000);
  if (!minutes) return Math.max(1, Math.floor(ms / 1000)) + ' s';
  const hours = Math.floor(minutes / 60);
  if (!hours) return minutes + ' min';
  return hours.toLocaleString(region) + ' h' + (minutes % 60 ? ' ' + (minutes % 60) + ' min' : '');
}
export function playtime(root, games, me, only, plays) {
  if (!root) return;
  if (!proEnabled('time')) {
    root.replaceChildren();
    return;
  }
  const key = only ? 'gameRange' : 'homeRange';
  const ranges = [
    [0, tr`Siempre`],
    [1, tr`1 día`],
    [7, tr`7 días`],
    [30, tr`30 días`],
    [90, tr`90 días`],
  ];
  const saved = readLocal('ranges');
  let days = ranges.find(([d]) => saved[key] === d)?.[0] ?? (only ? 0 : 30);
  const history = timeHistory(timeKey(me));
  const list = only ? [only] : games;
  const pageSize = 4;
  let ranking, offset = 0;
  root.innerHTML = `<div class="rp-time-panel">
    <div class="rp-time-head">
      <div class="rp-time-stat">
        <span class="rp-time-caption">${icon('clock')}${only ? tr`Tiempo jugado` : tr`Tiempo total`}</span>
        <strong class="rp-duration" aria-live="polite" aria-atomic="true"></strong>
      </div>
      <label class="rp-period">
        <select aria-label="${tr`Periodo de juego`}">${ranges.map(([n, label]) => `<option value="${n}" ${days === n ? 'selected' : ''}>${label}</option>`).join('')}</select>
        ${icon('downchev')}
      </label>
    </div>
    ${only ? '' : `<div class="rp-time-ranking">
      <div class="rp-time-nav"><strong>${tr`Tus más jugados`}</strong>
      <button type="button" data-step="-1" aria-label="${tr`Anteriores`}">${icon('downchev')}</button>
      <button type="button" data-step="1" aria-label="${tr`Siguientes`}">${icon('downchev')}</button></div>
      <div class="rp-plays" aria-live="polite"></div>
    </div>`}
  </div>`;
  const stat = root.querySelector('.rp-time-stat');
  const total = root.querySelector('.rp-duration');
  const period = root.querySelector('select');
  const track = root.querySelector('.rp-plays');
  const steps = root.querySelectorAll('[data-step]');
  function renderPage() {
    track.innerHTML = ranking.slice(offset, offset + pageSize)
      .map(({ g, ms }) => `<a href="#juego/${g.gameId || g.id}">${imagen(g.icon || g.cover, { forma: g.icon ? 1 : 16 / 9, ancho: '40px' })}<span>${esc(g.title)}</span><strong>${duration(ms)}</strong></a>`)
      .join('') || (!me
        ? `<button class="rp-verify" data-act="account">${tr`Iniciar sesión en Romevox`}</button>`
        : `<a class="rp-verify" href="#descubrir">${tr`Explorar juegos`}</a>`);
    for (const b of steps) {
      b.hidden = ranking.length <= pageSize;
      b.disabled = b.dataset.step === '1' ? offset + pageSize >= ranking.length : offset <= 0;
    }
  }
  function render() {
    const local = localTimes(history, days);
    let accountTime = 0;
    ranking = list.map((g) => {
      const device = validTime(local[g.id]);
      const account = !days && me?.id != null ? validTime(plays?.[g.id]?.playedSeconds) * 1000 : 0;
      accountTime += account;
      // Las mismas sesiones pueden estar incluidas en ambos contadores.
      return { g, ms: Math.max(device, account) };
    }).filter(({ ms }) => ms > 0).sort((a, b) => b.ms - a.ms);
    total.textContent = duration(ranking.reduce((sum, item) => sum + item.ms, 0));
    if (accountTime) {
      const sources = only
        ? tr`Tu cuenta registra ${duration(accountTime)} y este navegador registra ${duration(validTime(local[only.id]))}.`
        : tr`Tu cuenta y este navegador pueden incluir las mismas partidas.`;
      stat.title = tr`${sources} Para cada juego se usa el mayor de los dos tiempos.`;
    } else {
      stat.title = tr`Tiempo registrado en este navegador${days ? tr` durante el periodo elegido.` : tr` desde el primer día guardado.`}`;
    }
    period.setAttribute('aria-description', stat.title);
    if (track) renderPage();
  }
  period.onchange = (e) => {
    days = Number(e.target.value);
    offset = 0;
    storeLocal('ranges', { ...readLocal('ranges'), [key]: days });
    render();
  };
  for (const b of steps)
    b.onclick = () => {
      offset += Number(b.dataset.step) * pageSize;
      renderPage();
    };
  render();
}

export function inventoryPrice(me) {
  return items.filter((i) => i.price > 0 && me?.owned?.includes(i.sku)).reduce((sum, i) => sum + i.price, 0);
}
export function bindChrome() {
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
  el.innerHTML = `<small>Romevox</small><strong>${tr`¡Fiesta de<br>regalos!`}</strong><span>${character(santa, true)}${character({ ...santa, face: 4, hair: 3, cap: 9, suit: 4 }, true)}${character({ ...santa, cap: 8, face: 0, hair: 1 }, true)}</span>`;
}
export function pressPage(main, games) {
  main.innerHTML = `<section class="rp-press cfg"><h1>${tr`Sala de prensa`}</h1><h2>${tr`Novedades de Romevox`}</h2>
 ${games
   .slice()
   .sort((a, b) => b.updated.localeCompare(a.updated))
   .map(
     (g) =>
       `<a class="rp-news" href="#juego/${g.gameId || g.id}">${imagen(g.cover, { forma: 16 / 9, ancho: '32vw' })}<div><small>${tr`${esc(g.updated)} · Versión ${g.version}`}</small><h2>${esc(g.title)}</h2><p>${esc(g.notes || g.summary)}</p></div></a>`,
   )
   .join('')}
 <a class="cfg-go" href="#creador/rocket-meteor" data-rocket-link>Rocket Meteor <span>›</span></a><a class="cfg-go" href="../Romevox-Studio/">Romevox Studio <span>›</span></a></section>`;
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
        `<a href="#mercado/${encodeURIComponent(i.sku)}">${icon('inventory')}<span>${esc(i.name)}</span><small>${i.price === null ? tr`Premio` : i.price ? i.price + ' ★' : tr`Gratis`}</small></a>`,
    )
    .join('');
}
export function genreTools(root, games, { slug, genres, sortBy, search, active }) {
  if (!root) return;
  const all = [...new Set(games.map((g) => g.genre))];
  const opt = (v, k) => `<option value="${esc(v)}">${esc(k)}</option>`;
  root.innerHTML = `<div>${tr`Búsqueda por género`}</div>
 <div><select aria-label="${tr`Género avanzado`}"><option value="">${tr`Todos los géneros`}</option>${all.map((g) => opt(genres[g] || '', tr(g))).join('')}</select>
 <select aria-label="${tr`Subgénero`}"></select><select aria-label="${tr`Clasificación`}"><option value="activos">${tr`Más jugadores`}</option><option value="tendencia">${tr`Más visitas`}</option><option value="votos">${tr`Más me gusta`}</option><option value="nuevos">${tr`Más recientes`}</option><option value="peso">${tr`Más ligeros`}</option></select>
 <button type="button">${tr`Buscar`}</button></div>`;
  const [genre, sub, order] = root.querySelectorAll('select');
  genre.value = slug;
  function options() {
    sub.disabled = !genre.value;
    sub.innerHTML =
      opt('', sub.disabled ? tr`Elige un género` : tr`Todos los subgéneros`) +
      [...new Set(games.filter((g) => genres[g.genre] === genre.value).map((g) => g.subgenre))]
        .map((g) => opt(g, tr(g)))
        .join('');
  }
  options();
  if (active) sub.value = active;
  genre.onchange = options;
  if (Array.from(order.options).some((o) => o.value === sortBy)) order.value = sortBy;
  root.querySelector('button').onclick = () => search(genre.value, sub.value, order.value);
}
