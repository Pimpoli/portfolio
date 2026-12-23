import { region, tr } from './idioma.js?v=1';
import { escapeHtml as esc, markedName } from './accounts.js?v=27';
import { character } from './appearance.js?v=24';
import { icon as base } from './icons.js?v=9';

// Iconos que solo usa el panel
const Trazos = {
  shield: 'M12 2 4 5v6c0 5.5 3.4 9.4 8 11 4.6-1.6 8-5.5 8-11V5Zm-3.5 10 2.5 2.5 4.5-5',
  flag: 'M5 22V3m0 1h12l-2.5 4.5L17 13H5',
  eye: 'M1.5 12S5 5 12 5s10.5 7 10.5 7S19 19 12 19 1.5 12 1.5 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  trash: 'M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 5v6m4-6v6',
  ban: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM5 5l14 14',
  warn: 'M12 3 1.8 20.5h20.4ZM12 10v5m0 2.5v.1',
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM19 3v4m-2-2h4',
};

export const icon = (name) =>
  Trazos[name]
    ? `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${Trazos[name]}"/></svg>`
    : base(name);

export { esc };

export const Niveles = ['', tr`Revisor`, tr`Moderador`, tr`Admin`, tr`Dueño`];

export const Permisos = {
  revisar: tr`Revisar juegos`,
  moderar: tr`Denuncias, avisos y suspensiones de hasta 7 días`,
  banear: tr`Banear y suspender más de 7 días`,
  juegos: tr`Ocultar juegos y volver a versiones anteriores`,
  insignias: tr`Dar y quitar la verificación azul`,
  palabras: tr`Editar la lista de la censura`,
  registro: tr`Ver el registro`,
  equipo: tr`Decidir quién trabaja en Romevox`,
};

export const Sanciones = {
  aviso: tr`Advertencia`,
  chat: tr`Chat suspendido`,
  suspension: tr`Cuenta suspendida`,
  ban: tr`Baneo`,
};

export const Categorias = {
  menores: tr`Contacto con menores`,
  autolesion: tr`Autolesiones`,
  amenaza: tr`Amenazas`,
  acoso: tr`Acoso`,
  odio: tr`Odio`,
  datos: tr`Datos personales`,
  fuera: tr`Hablar fuera de la web`,
  sexual: tr`Sexual`,
  estafa: tr`Estafa o spam`,
  otro: tr`Otro`,
};

export const Lugares = {
  chat: tr`Chat privado`,
  muro: tr`Muro de comunidad`,
  nombre: tr`Nombre`,
  perfil: tr`Perfil`,
  juego: tr`Ficha de juego`,
  comunidad: tr`Comunidad`,
};

// La IA firma sin @ porque no es una cuenta
export const quien = (h) => (h === 'IA de ROME' ? tr`IA de Romevox` : '@' + esc(h));

export const Gravedad = ['', tr`Baja`, tr`Media`, tr`Alta`, tr`Máxima`];

export const fecha = (t) =>
  new Date(t * 1000).toLocaleString(region, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function hace(t) {
  const s = Math.max(0, Date.now() / 1000 - t);
  if (s < 60) return tr`ahora`;
  if (s < 3600) return tr`hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return tr`hace ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? tr`ayer` : d < 30 ? tr`hace ${d} días` : fecha(t);
}

export function plazo(horas) {
  if (!horas) return tr`para siempre`;
  if (horas % 24) return horas === 1 ? tr`1 hora` : tr`${horas} horas`;
  return horas === 24 ? tr`1 día` : tr`${horas / 24} días`;
}

export const chip = (texto, tono = '') => `<span class="ad-chip ${tono}">${esc(texto)}</span>`;

export const boton = (accion, texto, { id = '', valor = '', estilo = '', dibujo = '', off = '' } = {}) =>
  `<button type="button" class="btn ${estilo}" data-ad="${accion}" data-id="${esc(id)}" data-valor="${esc(valor)}" ${off ? `disabled title="${esc(off)}"` : ''}>${dibujo ? icon(dibujo) : ''}${texto}</button>`;

export const cara = (p) => `<span class="ad-cara">${p?.avatar ? character(p.avatar, true) : icon('user')}</span>`;

export const nombre = (p) => (p?.handle ? markedName('@' + p.handle, p) : `<i>${tr`Sin nombre público`}</i>`);

export const vacio = (dibujo, titulo, texto) =>
  `<div class="ad-vacio">${icon(dibujo)}<h2>${titulo}</h2><p>${texto}</p></div>`;

export const dato = (texto, valor) => `<div><dt>${texto}</dt><dd>${valor}</dd></div>`;

const Fallos = {
  own: tr`No puedes hacer esto con tu propia cuenta o tu propio juego.`,
  rank: tr`Esa persona tiene tu mismo nivel o uno superior.`,
  level: tr`Tu nivel no permite esta acción.`,
  owner: tr`Al Dueño no se le puede cambiar nada desde el panel.`,
  otp: tr`El código no es correcto o ya se usó. Espera al siguiente.`,
  mfa: tr`Activa la verificación en dos pasos para entrar.`,
  closed: tr`La sesión del panel caducó. Vuelve a escribir tu código.`,
  claimed: tr`Otra persona ya está revisando este juego.`,
  changed: tr`El autor envió otro paquete. Revisa la versión nueva.`,
  unplayed: tr`Juega esta versión antes de aprobarla.`,
  same: tr`Quien puso la sanción no decide la apelación.`,
  reason: tr`Escribe el motivo, con 5 letras como mínimo.`,
  gone: tr`Esto ya no existe o ya se resolvió.`,
};

export const fallo = (e) =>
  Fallos[e.code] ||
  { 401: tr`Inicia sesión para continuar.`, 403: tr`Tu nivel no permite esta acción.`, 404: Fallos.gone, 409: tr`Alguien lo cambió antes. Se actualizó la página.`, 429: tr`Demasiadas acciones seguidas. Espera un minuto.` }[e.status] ||
  tr`No se pudo conectar. Vuelve a intentarlo.`;

// Una sola ventana para todas las acciones que piden motivo
export function ventana(raiz, { titulo, cuerpo, aceptar, estilo = 'primary', alEnviar, alAbrir }) {
  raiz.querySelector('.ad-ventana')?.remove();
  const caja = document.createElement('dialog');
  caja.className = 'ad-ventana';
  caja.setAttribute('aria-labelledby', 'ad-ventana-titulo');
  caja.tabIndex = -1;
  caja.innerHTML = `<form><div class="ad-ventana-alto"><h2 id="ad-ventana-titulo">${titulo}</h2>
    <button type="button" class="square" data-cerrar aria-label="${tr`Cerrar`}">${icon('close')}</button></div>
    ${cuerpo}<p class="ad-error" role="alert" hidden></p>
    <div class="ad-ventana-pie"><button type="button" class="btn" data-cerrar>${tr`Cancelar`}</button><button class="btn ${estilo}">${aceptar}</button></div></form>`;
  raiz.append(caja);
  const error = caja.querySelector('.ad-error');
  caja.addEventListener('click', (e) => {
    if (e.target === caja || e.target.closest('[data-cerrar]')) caja.close();
  });
  caja.addEventListener('close', () => caja.remove());
  caja.querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const enviar = caja.querySelector('.ad-ventana-pie .btn:last-child');
    enviar.disabled = true;
    error.hidden = true;
    try {
      await alEnviar(new FormData(e.target));
      caja.close();
    } catch (problema) {
      error.textContent = problema.texto || fallo(problema);
      error.hidden = false;
    }
    enviar.disabled = false;
  });
  caja.showModal();
  caja.focus();
  alAbrir?.(caja);
  return caja;
}

export const motivo = (texto = tr`Motivo`, ayuda = '') =>
  `<label class="ad-campo"><span>${texto}</span><textarea name="reason" rows="3" minlength="5" maxlength="500" required></textarea>${ayuda ? `<small>${ayuda}</small>` : ''}</label>`;

// Frases hechas para no escribir siempre lo mismo. Se pueden retocar antes de enviar
export const frases = (lista) =>
  `<div class="ad-frases">${lista.map((t) => `<button type="button" data-frase>${esc(t)}</button>`).join('')}</div>`;

export function ponerFrases(caja) {
  const area = caja.querySelector('textarea[name=reason]');
  caja.querySelectorAll('[data-frase]').forEach((b) =>
    b.addEventListener('click', () => {
      area.value = (area.value.trim() ? area.value.trim() + ' ' : '') + b.textContent;
      area.focus();
    }),
  );
}
