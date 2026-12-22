import { tr } from './idioma.js?v=1';
import { escapeHtml as esc } from './accounts.js?v=21';
import { icon } from './icons.js?v=9';

// Lo mismo que en Discord: **negrita**, *cursiva*, __subrayado__, ~~tachado~~, `codigo` y ||oculto||
const Marcas = [
  [/`([^`\n]+)`/, 'code'],
  [/\|\|(?=\S)([^]*?\S)\|\|/, 'oculto'],
  [/\*\*(?=\S)([^]*?\S)\*\*(?!\*)/, 'b'],
  [/__(?=\S)([^]*?\S)__(?!_)/, 'u'],
  [/~~(?=\S)([^]*?\S)~~/, 's'],
  [/\*(?=[^\s*])([^*]*?[^\s*])\*/, 'i'],
  // Un nombre_con_guiones no es cursiva
  [/(?<![\p{L}\p{N}_\\])_(?=[^\s_])([^_]*?[^\s_])_(?![\p{L}\p{N}_])/u, 'i'],
];

// Parte el texto en trozos: { t } es texto normal y { marca, hijos } va resaltado
function partir(texto, dentro = 0) {
  let primera;
  if (dentro < 5)
    for (const [regla, marca] of Marcas) {
      const m = regla.exec(texto);
      if (m && (!primera || m.index < primera.m.index)) primera = { m, marca };
    }
  if (!primera) return texto ? [{ t: texto }] : [];
  const { m, marca } = primera;
  return [
    ...(m.index ? [{ t: texto.slice(0, m.index) }] : []),
    { marca, hijos: marca === 'code' ? [{ t: m[1] }] : partir(m[1], dentro + 1) },
    ...partir(texto.slice(m.index + m[0].length), dentro),
  ];
}
const pintar = (trozos) =>
  trozos
    .map(({ t, marca, hijos }) => {
      if (!marca) return esc(t);
      if (marca === 'oculto')
        return `<span class="tx-oculto" role="button" tabindex="0" aria-label="${tr`Texto oculto. Toca para verlo`}"><span>${pintar(hijos)}</span></span>`;
      return `<${marca}>${pintar(hijos)}</${marca}>`;
    })
    .join('');

export const resaltar = (texto) => pintar(partir(String(texto || '')));

// Un mensaje entero. Lo que empieza con > es una cita
export function mensaje(texto) {
  let html = '',
    grupo = [],
    cita = false;
  const cerrar = () => {
    if (grupo.length) html += cita ? `<span class="tx-cita">${resaltar(grupo.join('\n'))}</span>` : resaltar(grupo.join('\n'));
    grupo = [];
  };
  for (const linea of String(texto || '').split('\n')) {
    const es = /^> ?\S/.test(linea);
    if (es !== cita) cerrar();
    cita = es;
    grupo.push(es ? linea.replace(/^> ?/, '') : linea);
  }
  cerrar();
  return html;
}

// Para la lista de chats: sin marcas y sin enseñar lo oculto
export const liso = (texto) => {
  const junta = (trozos) => trozos.map(({ t, marca, hijos }) => (marca === 'oculto' ? tr`(oculto)` : marca ? junta(hijos) : t)).join('');
  return junta(partir(String(texto || '').replace(/^> ?(?=\S)/gm, '')));
};

function destapar(e) {
  const oculto = e.target.closest?.('.tx-oculto:not(.visto)');
  if (!oculto || (e.type === 'keydown' && !['Enter', ' '].includes(e.key))) return;
  e.preventDefault();
  e.stopPropagation();
  oculto.classList.add('visto');
  for (const a of ['role', 'tabindex', 'aria-label']) oculto.removeAttribute(a);
}

const Botones = [
  ['**', tr`Negrita`, `<b>B</b>`, 'b'],
  ['*', tr`Cursiva`, `<i>I</i>`, 'i'],
  ['__', tr`Subrayado`, `<u>U</u>`, 'u'],
  ['~~', tr`Tachado`, `<s>S</s>`],
  ['`', tr`Código`, '&lt;/&gt;'],
  ['||', tr`Ocultar`, icon('eye')],
];

// Pone o quita la marca en lo que esta elegido
function marcar(caja, marca) {
  const { value, selectionStart: a, selectionEnd: b } = caja;
  const elegido = value.slice(a, b),
    nucleo = elegido.trim(),
    n = marca.length;
  if (!nucleo) return;
  const desde = a + elegido.indexOf(nucleo),
    hasta = desde + nucleo.length;
  // * tambien esta dentro de **, asi que se mira que no haya otro al lado
  const puesta =
    value.slice(desde - n, desde) === marca &&
    value.slice(hasta, hasta + n) === marca &&
    (marca !== '*' || value[desde - 2] !== '*' || value.slice(desde - 3, desde) === '***');
  if (!puesta && caja.maxLength > 0 && value.length + n * 2 > caja.maxLength) return;
  if (puesta) caja.setSelectionRange(desde - n, hasta + n);
  else caja.setSelectionRange(desde, hasta);
  const nuevo = puesta ? nucleo : marca + nucleo + marca;
  // Con execCommand se puede deshacer con Ctrl+Z
  if (!document.execCommand('insertText', false, nuevo)) {
    caja.setRangeText(nuevo);
    caja.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const inicio = puesta ? desde - n : desde + n;
  caja.setSelectionRange(inicio, inicio + nucleo.length);
}

let barra;
const conBarra = () => {
  const caja = document.activeElement;
  return caja?.matches?.('textarea[data-resaltar]') ? caja : null;
};
function ponerBarra() {
  const caja = conBarra();
  if (!caja || !caja.value.slice(caja.selectionStart, caja.selectionEnd).trim()) return barra?.remove();
  if (!barra) {
    barra = document.createElement('div');
    barra.className = 'tx-barra';
    barra.setAttribute('role', 'toolbar');
    barra.setAttribute('aria-label', tr`Resaltar texto`);
    barra.innerHTML = Botones.map(([m, titulo, dibujo]) => `<button type="button" data-marca="${m}" title="${titulo}" aria-label="${titulo}">${dibujo}</button>`).join('');
    // Sin esto el Texto pierde lo que estaba elegido
    barra.onpointerdown = barra.onmousedown = (e) => e.preventDefault();
    barra.onclick = (e) => {
      const b = e.target.closest('[data-marca]');
      if (b && conBarra()) marcar(conBarra(), b.dataset.marca);
    };
  }
  const dentro = caja.closest('dialog') || document.body;
  if (barra.parentNode !== dentro) dentro.append(barra);
  const r = caja.getBoundingClientRect();
  barra.style.left = Math.max(8, Math.min(r.left, innerWidth - barra.offsetWidth - 8)) + 'px';
  barra.style.top = Math.max(8, r.top - barra.offsetHeight - 8) + 'px';
}

document.addEventListener('click', destapar, true);
document.addEventListener('keydown', destapar, true);
document.addEventListener('selectionchange', ponerBarra);
document.addEventListener('focusout', () => setTimeout(ponerBarra));
addEventListener('resize', ponerBarra);
addEventListener('scroll', ponerBarra, { capture: true, passive: true });
document.addEventListener('keydown', (e) => {
  const caja = (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && conBarra();
  const boton = caja && Botones.find((b) => b[3] === e.key.toLowerCase());
  if (!boton) return;
  e.preventDefault();
  marcar(caja, boton[0]);
});
