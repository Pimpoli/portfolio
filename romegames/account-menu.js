import { tr } from './idioma.js?v=1';
import { request } from './api.js?v=13';
import { character } from './appearance.js?v=24';
import { markedName } from './accounts.js?v=26';
import { icon } from './icons.js?v=9';
import { readAccounts, saveAccounts, remembered } from './sesion.js?v=1';

const plus = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>';
const exit = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/></svg>';

// Conservar únicamente los datos públicos de la tarjeta, nunca el estado privado.
function card(profile) {
  if (!profile?.id && !profile?.userId) return null;
  const { id, userId, handle, avatar, verified, staff } = profile;
  return { id, userId, handle, avatar, verified, staff };
}

function same(a, b) {
  if (!a || !b) return false;
  return a.id && b.id ? a.id === b.id : !!a.userId && a.userId === b.userId;
}

function identity(profile, active) {
  const name = profile.handle || (Number.isSafeInteger(profile.userId) ? tr`Cuenta ${profile.userId}` : tr`Cuenta Romevox`);
  const avatar = profile.avatar ? character(profile.avatar, true) : icon('user');
  return `<span class="am-avatar" aria-hidden="true">${avatar}</span>
    <span class="am-name"><strong>${markedName(name, profile)}</strong>
    ${active ? `<small>${tr`Cuenta activa`}</small>` : ''}</span>
    ${active ? icon('check') : icon('next')}`;
}

export function accountMenu({ get, login, enter, toast }) {
  const sessions = new Map(readAccounts());
  let opened;

  // Otra pestaña puede haber añadido o cerrado cuentas.
  function sync() {
    const saved = readAccounts();
    for (const key of sessions.keys())
      if (key !== get().token && remembered(key) && !saved.some((row) => row[0] === key)) sessions.delete(key);
    for (const [key, profile] of saved) sessions.set(key, profile);
  }

  function remember() {
    sync();
    const { token, social } = get();
    const current = card(social?.profile);
    if (!token || !current || social.offline) return;
    for (const [key, profile] of sessions) {
      if (key === token || same(current, profile)) sessions.delete(key);
    }
    sessions.set(token, current);
    saveAccounts(sessions);
  }

  function forget() {
    sync();
    sessions.delete(get().token);
    saveAccounts(sessions);
    close();
  }

  function clearOthers() {
    sync();
    const current = get().token;
    for (const key of sessions.keys()) if (key !== current) sessions.delete(key);
    saveAccounts(sessions);
    close();
  }

  function close() {
    if (!opened) return;
    const { anchor, menu, previous, events } = opened;
    opened = null;
    events.abort();
    menu.remove();
    for (const [key, value] of previous) {
      if (value === null) anchor.removeAttribute(key);
      else anchor.setAttribute(key, value);
    }
  }

  function toggle(anchor) {
    const closing = opened?.anchor === anchor;
    close();
    if (closing) return;
    const current = get().token;
    remember();
    const guest = !current && sessions.size > 0;
    if (!guest && !sessions.has(current)) return login();
    if (!anchor?.isConnected) return;

    // Cada botón se asocia en memoria. No se escribe ningún token en el HTML.
    const targets = new WeakMap();
    const menu = document.createElement('div');
    menu.className = 'account-menu';
    menu.id = 'rome-accounts';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', tr`Cambiar de cuenta`);
    menu.innerHTML = `
      ${guest ? `<small class="am-help">${tr`Elige una cuenta para entrar.`}</small>` : `<div class="am-person am-current">${identity(sessions.get(current), true)}</div>`}
      <div class="am-accounts"></div>
      <button type="button" data-add-account>${plus}${tr`Añadir cuenta`}</button>
      <small class="am-help">${tr`Se recuerdan las cuentas en las que elegiste «Recordarme».`}</small>
      <small class="am-message" role="status"></small>
      ${guest ? '' : `<hr>
      <a href="#perfil">${icon('user')}${tr`Mi perfil`}</a>
      <a href="#avatar">${icon('inventory')}${tr`Editar Personaje`}</a>
      <a href="#biblioteca">${icon('library')}${tr`Mis juegos`}</a>
      <a href="#configuracion">${icon('settings')}${tr`Configuración`}</a>
      <hr>
      <button type="button" data-act="logout">${exit}${tr`Cerrar sesión`}</button>`}`;
    const list = menu.querySelector('.am-accounts');
    const message = menu.querySelector('.am-message');
    const controls = () => Array.from(menu.querySelectorAll('a, button'));
    for (const [key, profile] of [...sessions].reverse()) {
      if (key === current) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'am-person';
      button.innerHTML = identity(profile, false);
      targets.set(button, key);
      list.append(button);
    }
    for (const item of controls()) {
      item.setAttribute('role', 'menuitem');
      item.tabIndex = -1;
    }
    const previous = ['aria-expanded','aria-controls','aria-haspopup'].map((key) => [key,anchor.getAttribute(key)]);
    const events = new AbortController();
    const { signal } = events;
    const capture = { capture: true, signal };
    opened = { anchor, menu, previous, events };
    anchor.setAttribute('aria-expanded', 'true');
    anchor.setAttribute('aria-controls', menu.id);
    anchor.setAttribute('aria-haspopup', 'menu');
    document.body.append(menu);

    function place() {
      if (!anchor.isConnected || document.body.classList.contains('playing')) return close();
      const r = anchor.getBoundingClientRect();
      const width = window.innerWidth, height = window.innerHeight;
      const gap = 8;
      const below = height - r.bottom - gap * 2;
      const above = r.top - gap * 2;
      const up = below < menu.scrollHeight && above > below;
      menu.style.maxHeight = Math.max(60, up ? above : below) + 'px';
      const rect = menu.getBoundingClientRect();
      const x = r.left > width / 2 ? r.right - rect.width : r.left;
      menu.style.left = Math.max(gap, Math.min(x, width - gap - rect.width)) + 'px';
      menu.style.top = Math.max(gap, up ? r.top - rect.height - gap : r.bottom + gap) + 'px';
    }
    function outside(event) {
      if (!menu.contains(event.target) && !anchor.contains(event.target)) close();
    }
    function keys(event) {
      if (event.key === 'Escape' || event.key === 'Tab') {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
        }
        close();
        anchor.focus({ preventScroll: true });
        return;
      }
      const rows = controls();
      const n = rows.length;
      const index = rows.indexOf(document.activeElement);
      const step = { ArrowDown: (index + 1) % n, ArrowUp: (index + n - 1) % n, Home: 0, End: n - 1 };
      if (!Object.hasOwn(step, event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      rows[step[event.key]].focus();
    }

    async function switchTo(button, key) {
      if (menu.hasAttribute('aria-busy')) return;
      const valid = () => !signal.aborted && current === get().token && sessions.has(key);
      const invalid = () => {
        sessions.delete(key);
        saveAccounts(sessions);
        button.remove();
        message.textContent = tr`La sesión caducó. Añade la cuenta para volver a entrar.`;
        menu.querySelector('[data-add-account]').focus();
      };
      menu.setAttribute('aria-busy', 'true');
      message.textContent = tr`Comprobando sesión…`;
      try {
        const state = await request('state', null, key);
        if (!valid()) return;
        if (!same(sessions.get(key), card(state.profile))) return invalid();
      } catch (error) {
        if (!valid()) return;
        if ([401,403].includes(error.status)) return invalid();
        message.textContent = tr`No se pudo comprobar la sesión. Revisa tu conexión y vuelve a intentarlo.`;
        return;
      } finally {
        menu.removeAttribute('aria-busy');
      }
      close();
      try {
        await enter(key);
      } catch {
        toast(tr`No se pudo cambiar de cuenta. Vuelve a intentarlo.`);
      }
    }

    menu.addEventListener('click', (event) => {
      const button = event.target.closest('button, a');
      if (!button) return;
      const key = targets.get(button);
      if (key) {
        event.stopPropagation();
        void switchTo(button, key);
        return;
      }
      close();
      if (button.hasAttribute('data-add-account')) login();
      // La navegación y el cierre de sesión siguen la ruta normal del portal.
    }, { signal });
    for (const type of ['pointerdown','click','focusin']) document.addEventListener(type, outside, capture);
    document.addEventListener('keydown', keys, capture);
    window.addEventListener('hashchange', close, { signal });
    window.addEventListener('resize', place, { signal });
    document.addEventListener('scroll', place, capture);
    place();
    if (!signal.aborted) controls()[0].focus({ preventScroll: true });
  }

  window.addEventListener('pagehide', () => {
    close();
    sessions.clear();
  });
  return { toggle, remember, forget, close, clearOthers };
}
