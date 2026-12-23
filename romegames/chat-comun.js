import { region, tr } from './idioma.js?v=1';
import { escapeHtml as esc } from './accounts.js?v=26';
import { localDisplayName } from './friends.js?v=32';
import { icon } from './icons.js?v=9';

export const servidor = 'https://140-82-29-142.sslip.io/romegames-api/';
// Cada dibujo de un personaje lleva un numero nuevo, asi que para comparar se quita
export const sello = (html) => html.replace(/\bshine\d+/g, '');
export const esPersona = (id) => /^[a-f0-9]{20}$/.test(id || '');
export const nombre = (p) => localDisplayName(p) || p.handle;
export const estado = (p, games) => {
  if (p.playing) return tr`Jugando a ${games.find((g) => g.id === p.playing)?.title || tr`un juego`}`;
  if (p.studio) return tr`En Romevox Studio`;
  return p.online ? tr`En línea` : tr`Sin conexión`;
};

const dia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const diasAtras = (t) => Math.round((dia(new Date()) - dia(new Date(t * 1000))) / 86400000);
export const hora = (t) => new Date(t * 1000).toLocaleTimeString(region, { hour: 'numeric', minute: '2-digit' });
// En la lista: la hora si es de hoy, si no el dia
export function fechaCorta(t) {
  const n = diasAtras(t);
  if (n <= 0) return hora(t);
  if (n === 1) return tr`Ayer`;
  return new Date(t * 1000).toLocaleDateString(region, { day: 'numeric', month: 'short' });
}
export function fechaDia(t) {
  const n = diasAtras(t);
  if (n <= 0) return tr`Hoy`;
  if (n === 1) return tr`Ayer`;
  return new Date(t * 1000).toLocaleDateString(region, { weekday: 'long', day: 'numeric', month: 'long' });
}

// Diferencia entre el reloj del servidor y el de este aparato
let desfase = 0;
export const ajustarReloj = (t) => Number.isFinite(t) && (desfase = t - Date.now() / 1000);
export function quedan(fin) {
  const s = Math.max(0, fin - Date.now() / 1000 - desfase);
  // Recien mandado tiene que decir 48 y no 47
  if (s >= 7200) return tr`${Math.round(s / 3600)} horas`;
  if (s >= 3600) return tr`1 hora`;
  if (s >= 120) return tr`${Math.floor(s / 60)} minutos`;
  return s >= 60 ? tr`1 minuto` : tr`menos de un minuto`;
}
setInterval(() => {
  for (const el of document.querySelectorAll('[data-fin]')) el.textContent = quedan(Number(el.dataset.fin));
}, 15000);
export const cuenta = (fin) => `<span data-fin="${fin}">${quedan(fin)}</span>`;

export function ventana(titulo, clase, cuerpo) {
  const caja = document.createElement('dialog');
  caja.className = 'ch-ventana ' + clase;
  caja.setAttribute('aria-label', titulo);
  caja.innerHTML = `<div class="ch-ventana-arriba"><h2>${esc(titulo)}</h2><button type="button" class="ch-boton" data-cerrar aria-label="${tr`Cerrar`}">${icon('close')}</button></div>${cuerpo}`;
  caja.addEventListener('click', (e) => {
    if (e.target === caja || e.target.closest('[data-cerrar]')) caja.close();
  });
  caja.addEventListener('close', () => caja.remove());
  addEventListener('hashchange', () => caja.close(), { once: true });
  document.body.append(caja);
  caja.showModal();
  caja.tabIndex = -1;
  caja.focus();
  return caja;
}

// Pide los mensajes una sola vez para todas las ventanas abiertas
export function central({ get, api, refresh }) {
  const vistas = new Set();
  let lista = null,
    dueño = '',
    sello = null,
    vueltas = 0,
    reloj,
    ocupada = false;
  const yo = () => get().token && get().social.profile;
  function mirarCuenta() {
    const id = yo()?.id || '';
    if (id === dueño) return;
    dueño = id;
    lista = sello = null;
  }
  function avisar() {
    for (const v of vistas) v.alCambiar?.();
  }
  function sinLeer(total) {
    const me = yo();
    if (!me || me.unread === total) return;
    me.unread = total;
    refresh();
  }
  async function traer() {
    const de = dueño;
    const r = await api('inbox');
    if (de !== dueño) return;
    ajustarReloj(r.now);
    lista = r.list;
    avisar();
  }
  async function vuelta() {
    clearTimeout(reloj);
    mirarCuenta();
    for (const v of vistas) if (!v.el.isConnected) vistas.delete(v);
    const activas = [...vistas].filter((v) => v.activa());
    const charlas = activas.filter((v) => v.id);
    if (!ocupada && yo()?.chat && activas.length && !document.hidden) {
      ocupada = true;
      try {
        const de = dueño;
        const p = await api('chatPulse', { ids: charlas.map((v) => v.id) });
        if (de === dueño) {
          sinLeer(p.unread);
          if (!lista || p.list !== sello || vueltas++ % 5 === 0) {
            sello = p.list;
            await traer();
          }
          await Promise.all(charlas.map((v) => p.revs[v.id] !== v.rev && v.leer()));
        }
        for (const v of activas) v.sinRed?.(false);
      } catch {
        for (const v of activas) v.sinRed?.(true);
      }
      ocupada = false;
    }
    clearTimeout(reloj);
    if (vistas.size) reloj = setTimeout(vuelta, charlas.length ? 3500 : 9000);
  }
  document.addEventListener('visibilitychange', () => !document.hidden && vistas.size && vuelta());
  return {
    get lista() {
      mirarCuenta();
      return lista;
    },
    persona: (id) => lista?.find((p) => p.id === id),
    sinLeer,
    avisar,
    vuelta,
    sumar(v) {
      vistas.add(v);
      clearTimeout(reloj);
      reloj = setTimeout(vuelta);
    },
  };
}
