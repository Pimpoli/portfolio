import { tr } from './idioma.js?v=1';
import { escapeHtml as esc } from './accounts.js?v=25';
import { icon } from './icons.js?v=9';
import { imagen } from './imagen.js?v=2';
import { servidor, ventana } from './chat-comun.js?v=11';

const pagina = (g) => '#juego/' + (g.gameId || g.id);
const jugar = (g) => '#jugar/' + (g.gameId || g.id);
const plano = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const icono = (g, ancho) => imagen(g.icon || g.cover, { ancho: ancho + 'px', forma: g.icon ? 1 : 16 / 9 });

// Las capturas son privadas: se bajan con la sesion y se enseñan desde la memoria
const bajadas = new Map();
export function bajarCaptura(id, token) {
  if (!bajadas.has(id)) {
    if (bajadas.size > 40) {
      const [vieja, url] = bajadas.entries().next().value;
      bajadas.delete(vieja);
      url.then(URL.revokeObjectURL, () => {});
    }
    const pedida = fetch(servidor + 'media/captura/' + id, {
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    }).then(async (r) => {
      if (!r.ok) throw Error('Captura');
      return URL.createObjectURL(await r.blob());
    });
    pedida.catch(() => bajadas.delete(id));
    bajadas.set(id, pedida);
  }
  return bajadas.get(id);
}
export function ponerCapturas(raiz, token) {
  for (const img of raiz.querySelectorAll('img[data-captura]')) {
    const id = img.dataset.captura;
    img.removeAttribute('data-captura');
    bajarCaptura(id, token).then(
      (url) => (img.src = url),
      () => img.parentElement?.classList.add('sin-foto'),
    );
  }
}
export function verCaptura(id, titulo, token) {
  const caja = ventana(titulo, 'ch-visor', `<img data-captura="${id}" alt="${tr`Captura de ${esc(titulo)}`}">`);
  ponerCapturas(caja, token);
}

export function tarjetaJuego(g, foto) {
  if (!g) return `<div class="cj cj-nada">${tr`Este juego ya no está disponible.`}</div>`;
  const alto = foto ? Math.min(1.25, Math.max(0.4, foto.h / foto.w)) : 0;
  return `<article class="cj${foto ? ' con-foto' : ''}">
    ${foto ? `<button type="button" class="cj-foto" style="aspect-ratio:${(1 / alto).toFixed(3)}" data-ver-captura="${foto.id}" data-titulo="${esc(g.title)}" aria-label="${tr`Ver la captura en grande`}"><img data-captura="${foto.id}" alt="${tr`Captura de ${esc(g.title)}`}"></button>` : ''}
    <a class="cj-portada" href="${pagina(g)}">${imagen(g.cover, { forma: 16 / 9, ancho: '300px' })}
      <span class="cj-datos">${icono(g, 48)}<span><b>${esc(g.title)}</b><small>${esc(g.author || g.genre)}</small></span></span></a>
    <div class="cj-botones"><a class="btn primary" href="${jugar(g)}">${icon('play')}${tr`Jugar`}</a><a class="btn" href="${pagina(g)}">${tr`Ver página`}</a></div></article>`;
}

let ultimos;
export function pedirUltimos(api, dueño, otraVez = false) {
  if (otraVez || !ultimos || ultimos.dueño !== dueño || Date.now() - ultimos.cuando > 60000) {
    const datos = api('recentGames');
    datos.catch(() => (ultimos = null));
    ultimos = { dueño, cuando: Date.now(), datos };
  }
  return ultimos.datos;
}
export const olvidarUltimos = () => (ultimos = null);

// Hoja para elegir el juego: los 7 ultimos y un buscador para los demas
export function hojaJuegos(hoja, { api, me, games, publicos, elegir, cerrar }) {
  hoja.innerHTML = `<div class="ch-hoja-arriba"><b>${tr`Compartir un juego`}</b><button type="button" class="ch-boton" data-cerrar-hoja aria-label="${tr`Cerrar`}">${icon('close')}</button></div>
    <label class="ch-buscar">${icon('search')}<input type="search" placeholder="${tr`Buscar un juego`}" aria-label="${tr`Buscar un juego`}" autocomplete="off"></label>
    <div class="ch-hoja-lista" aria-live="polite"></div>`;
  const lugar = hoja.querySelector('.ch-hoja-lista');
  const buscar = hoja.querySelector('input');
  let jugados = [];
  const boton = (g) => `<button type="button" data-juego="${g.id}" title="${esc(g.title)}">${icono(g, 56)}<span>${esc(g.title)}</span></button>`;
  function pintar() {
    const q = plano(buscar.value.trim());
    const todos = publicos();
    if (q) {
      const van = todos.filter((g) => plano(g.title + ' ' + (g.author || '')).includes(q)).slice(0, 12);
      lugar.innerHTML = van.length ? `<div class="ch-juegos">${van.map(boton).join('')}</div>` : `<p>${tr`No hay ningún juego con ese nombre.`}</p>`;
      return;
    }
    const suyos = jugados.map((id) => todos.find((g) => g.id === id)).filter(Boolean);
    const otros = todos.filter((g) => !suyos.includes(g)).slice(0, 8);
    lugar.innerHTML =
      (suyos.length ? `<small>${tr`Jugados hace poco`}</small><div class="ch-juegos">${suyos.map(boton).join('')}</div>` : '') +
      (otros.length ? `<small>${suyos.length ? tr`Otros juegos` : tr`Juegos`}</small><div class="ch-juegos">${otros.map(boton).join('')}</div>` : '');
  }
  buscar.oninput = pintar;
  hoja.onclick = (e) => {
    if (e.target.closest('[data-cerrar-hoja]')) return cerrar();
    const id = e.target.closest('[data-juego]')?.dataset.juego;
    if (id) elegir(games.find((g) => g.id === id));
  };
  pintar();
  pedirUltimos(api, me.id).then(
    (r) => {
      jugados = r.games.map((x) => x.id);
      if (hoja.isConnected && !buscar.value) pintar();
    },
    () => {},
  );
  if (matchMedia('(hover: hover)').matches) buscar.focus({ preventScroll: true });
}

// Lo que va pegado al mensaje que se esta escribiendo: el juego y, si quiere, una captura suya
export function adjunto(caja, { api, me, juego, foto, token, cambiar }) {
  if (!juego) {
    caja.hidden = true;
    caja.replaceChildren();
    return;
  }
  caja.hidden = false;
  caja.innerHTML = `<div class="ch-adjunto-juego">${icono(juego, 36)}<b>${esc(juego.title)}</b><button type="button" class="ch-boton" data-quitar aria-label="${tr`Quitar el juego`}">${icon('close')}</button></div><div class="ch-fotos" hidden></div>`;
  const tira = caja.querySelector('.ch-fotos');
  caja.onclick = (e) => {
    if (e.target.closest('[data-quitar]')) return cambiar(null, null);
    const b = e.target.closest('[data-foto]');
    if (!b) return;
    foto = foto === b.dataset.foto ? null : b.dataset.foto;
    for (const x of tira.querySelectorAll('[data-foto]')) x.setAttribute('aria-pressed', String(x.dataset.foto === foto));
    cambiar(juego, foto);
  };
  pedirUltimos(api, me.id).then(
    (r) => {
      const suyas = r.shots.filter((s) => s.game === juego.id);
      if (!tira.isConnected || !suyas.length) return;
      tira.hidden = false;
      tira.innerHTML =
        `<small>${tr`Añade una captura tuya`}</small>` +
        suyas
          .map((s, i) => `<button type="button" data-foto="${s.id}" aria-pressed="${s.id === foto}" aria-label="${tr`Captura ${i + 1}`}"><img data-captura="${s.id}" alt=""></button>`)
          .join('');
      ponerCapturas(tira, token);
    },
    () => {},
  );
}
