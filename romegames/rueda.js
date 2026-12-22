import { tr } from './idioma.js?v=1';
// Rueda de colores. El angulo es el tono, lo lejos del centro la saturacion y la barra el brillo
import { icon } from './icons.js?v=9';

const Clave = 'rg.colores';
const Rapidos = [
  '#ffffff',
  '#b4b6bd',
  '#26243d',
  '#8d523b',
  '#ac2045',
  '#f94d88',
  '#ff8c55',
  '#ffd264',
  '#a4dc59',
  '#36d5cf',
  '#5185ff',
  '#8158ff',
];
const esColor = (c) => typeof c === 'string' && /^#[\da-f]{6}$/i.test(c);
const entre = (n, a, b) => Math.max(a, Math.min(b, n));

export function aHsv(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map((x) => parseInt(x, 16) / 255);
  const v = Math.max(r, g, b),
    d = v - Math.min(r, g, b);
  let h = 0;
  if (d) h = v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: v ? d / v : 0, v };
}
export function aHex({ h, s, v }) {
  const canal = (n) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return '#' + [5, 3, 1].map((n) => canal(n).toString(16).padStart(2, '0')).join('');
}

function recientes() {
  try {
    return JSON.parse(localStorage.getItem(Clave)).filter(esColor).slice(0, 6);
  } catch {
    return [];
  }
}
function recordar(color) {
  try {
    localStorage.setItem(Clave, JSON.stringify([color, ...recientes().filter((c) => c !== color)].slice(0, 6)));
  } catch {}
}

// Solo el circulo. El Estudio de Temas lo usa con su propia barra
export function disco({ etiqueta, alMover, alSoltar = () => {} }) {
  const el = document.createElement('div');
  el.className = 'rueda-disco';
  el.tabIndex = 0;
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-label', etiqueta);
  el.setAttribute('aria-valuemin', 0);
  el.setAttribute('aria-valuemax', 359);
  el.innerHTML = '<i></i>';
  let h = 0,
    s = 0,
    dedo = null,
    espera;
  function poner(tono, saturacion) {
    h = tono;
    s = saturacion;
    const a = (h * Math.PI) / 180;
    el.style.setProperty('--x', 50 + 50 * s * Math.sin(a) + '%');
    el.style.setProperty('--y', 50 - 50 * s * Math.cos(a) + '%');
    el.setAttribute('aria-valuenow', Math.round(h) % 360);
    el.setAttribute('aria-valuetext', tr`Tono ${Math.round(h) % 360}°, saturación ${Math.round(s * 100)} %`);
  }
  function seguir(e) {
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1,
      y = ((e.clientY - r.top) / r.height) * 2 - 1;
    let lejos = Math.min(1, Math.hypot(x, y));
    // Cerca del centro se queda en blanco, si no es muy dificil atinarle
    if (lejos < 0.06) lejos = 0;
    poner(lejos ? ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360 : h, lejos);
    alMover(h, s);
  }
  el.addEventListener('pointerdown', (e) => {
    if (e.button || dedo !== null) return;
    dedo = e.pointerId;
    el.setPointerCapture(dedo);
    el.focus({ preventScroll: true });
    e.preventDefault();
    seguir(e);
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId === dedo) seguir(e);
  });
  for (const fin of ['pointerup', 'pointercancel'])
    el.addEventListener(fin, (e) => {
      if (e.pointerId !== dedo) return;
      dedo = null;
      alSoltar();
    });
  el.addEventListener('keydown', (e) => {
    const paso = e.shiftKey ? 1 : 5;
    const [giro, sube] =
      { ArrowRight: [paso, 0], ArrowLeft: [-paso, 0], ArrowUp: [0, paso], ArrowDown: [0, -paso] }[e.key] || [];
    if (giro === undefined) return;
    e.preventDefault();
    poner((h + giro + 360) % 360, entre(s + sube / 100, 0, 1));
    alMover(h, s);
    clearTimeout(espera);
    espera = setTimeout(alSoltar, 350);
  });
  return { el, poner };
}

// alMover sale mientras se arrastra y alElegir al soltar
export function rueda({ color, colores = Rapidos, nombre = tr`Color`, alMover = () => {}, alElegir }) {
  const el = document.createElement('div');
  el.className = 'rueda';
  el.innerHTML = `<div class="rueda-lado">
    <label class="rueda-brillo"><span>${tr`Luminosidad`}</span><input type="range" min="0" max="100" aria-label="${tr`Luminosidad de ${nombre}`}"></label>
    <div class="rueda-codigo"><i></i><input type="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${tr`Código de color de ${nombre}`}"></div>
    <div class="rueda-muestras" role="group" aria-label="${tr`Colores rápidos`}"></div>
  </div>`;
  const barra = el.querySelector('[type=range]'),
    codigo = el.querySelector('[type=text]'),
    muestras = el.querySelector('.rueda-muestras');
  let tono, cuadro, apunta, bajo;

  const circulo = disco({
    etiqueta: tr`Color de ${nombre}`,
    alMover(h, s) {
      // Con un color casi negro no se notaria nada al tocar la rueda
      if (bajo) tono.v = 0.9;
      bajo = false;
      tono = { h, s, v: tono.v };
      mover();
    },
    alSoltar: elegir,
  });
  el.prepend(circulo.el);

  function pintar(escribir = true) {
    const hex = aHex(tono);
    circulo.poner(tono.h, tono.s);
    el.style.setProperty('--color', hex);
    el.style.setProperty('--puro', aHex({ ...tono, v: 1 }));
    el.style.setProperty('--sombra', (1 - tono.v) * 0.6);
    barra.value = Math.round(tono.v * 100);
    barra.setAttribute('aria-valuetext', barra.value + ' %');
    if (escribir) codigo.value = hex.toUpperCase();
    codigo.removeAttribute('aria-invalid');
    for (const b of muestras.children) b.setAttribute('aria-pressed', b.dataset.muestra === hex);
  }
  function mover(escribir) {
    pintar(escribir);
    cuadro ??= requestAnimationFrame(() => {
      cuadro = null;
      alMover(aHex(tono));
    });
  }
  function elegir() {
    cancelAnimationFrame(cuadro);
    cuadro = null;
    const hex = aHex(tono);
    codigo.value = hex.toUpperCase();
    clearTimeout(apunta);
    apunta = setTimeout(() => recordar(hex), 1200);
    alElegir(hex);
  }
  function poner(hex) {
    if (!esColor(hex)) return;
    const antes = tono;
    tono = aHsv(hex);
    // El gris no tiene tono, se queda donde estaba el punto
    if (antes && !tono.s) tono.h = antes.h;
    bajo = tono.v < 0.35;
    pintar();
  }
  function llenar() {
    // Los ultimos que se usaron van al final
    muestras.innerHTML = [...new Set([...colores, ...recientes()])]
      .map((c) => `<button type="button" data-muestra="${c}" style="--tone:${c}" aria-label="${tr`Color ${c.toUpperCase()}`}"></button>`)
      .join('');
  }
  barra.addEventListener('input', () => {
    bajo = false;
    tono.v = barra.valueAsNumber / 100;
    mover();
  });
  barra.addEventListener('change', elegir);
  codigo.addEventListener('input', () => {
    const hex = '#' + codigo.value.trim().replace('#', '').toLowerCase();
    if (!esColor(hex)) return codigo.setAttribute('aria-invalid', codigo.value.length > 6);
    tono = aHsv(hex);
    bajo = false;
    mover(false);
  });
  codigo.addEventListener('change', elegir);
  codigo.addEventListener('focus', () => codigo.select());
  codigo.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    codigo.blur();
  });
  // Dentro de un formulario o del Editor estos eventos no son de nadie mas
  for (const n of ['input', 'change', 'keydown']) el.addEventListener(n, (e) => e.key !== 'Escape' && e.stopPropagation());
  muestras.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    poner(b.dataset.muestra);
    elegir();
  });
  llenar();
  poner(esColor(color) ? color.toLowerCase() : '#ffffff');
  return { el, poner, color: () => aHex(tono) };
}

let abierta;
export const cerrarRueda = () => abierta?.hidePopover();

// La rueda en una ventanita al lado del boton. En el movil sale desde abajo
export function abrirRueda(boton, { titulo, quitar, alCerrar = () => {}, ...opciones }) {
  cerrarRueda();
  const caja = document.createElement('div');
  caja.className = 'rueda-caja';
  caja.popover = 'auto';
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-label', titulo);
  caja.innerHTML = `<div class="rueda-arriba"><strong></strong><button type="button" data-rueda="cerrar" aria-label="${tr`Cerrar`}" title="${tr`Cerrar`}">${icon('close')}</button></div>
    <div class="rueda-abajo"><button type="button" data-rueda="quitar" ${quitar ? '' : 'hidden'}>${tr`Color original`}</button><button type="button" data-rueda="cerrar" class="rueda-listo">${tr`Listo`}</button></div>`;
  caja.querySelector('strong').textContent = titulo;
  const pieza = rueda({ nombre: titulo.toLowerCase(), ...opciones });
  caja.querySelector('.rueda-arriba').after(pieza.el);
  // Con un dialog abierto lo de fuera no se puede tocar
  (boton.closest('dialog') || document.body).append(caja);
  caja.addEventListener('click', (e) => {
    const accion = e.target.closest('[data-rueda]')?.dataset.rueda;
    e.stopPropagation();
    if (accion === 'quitar') quitar();
    if (accion) caja.hidePopover();
  });
  caja.addEventListener('toggle', (e) => {
    if (e.newState !== 'closed') return;
    if (abierta === caja) abierta = null;
    caja.remove();
    removeEventListener('hashchange', cerrarRueda);
    alCerrar();
  });
  const r = boton.getBoundingClientRect();
  caja.showPopover();
  abierta = caja;
  addEventListener('hashchange', cerrarRueda);
  if (matchMedia('(min-width: 671px)').matches) {
    const { width: w, height: h } = caja.getBoundingClientRect();
    const x = r.right + 10 + w < innerWidth ? r.right + 10 : r.left - 10 - w > 0 ? r.left - 10 - w : r.left;
    caja.style.left = entre(x, 8, innerWidth - w - 8) + 'px';
    caja.style.top = entre(r.top + r.height / 2 - h / 3, 8, innerHeight - h - 8) + 'px';
  }
  pieza.el.querySelector('.rueda-disco').focus({ preventScroll: true });
  return pieza;
}
