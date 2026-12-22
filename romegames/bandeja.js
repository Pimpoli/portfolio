import { icon } from './icons.js?v=8';
import { imagen } from './imagen.js?v=2';
import { markedName } from './accounts.js?v=12';
import { chat, face } from './friends.js?v=17';

const folders = { inbox: 'Buzón', sent: 'Enviados', news: 'Noticias', archive: 'Archivo' };
const stamp = (t) =>
  new Date(t * 1000).toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
const folderLink = (tab, n = 1) => '#mensajes/' + tab + (n > 1 ? '/' + n : '');
function pager(tab, page, pages) {
  if (pages < 2) return '';
  const start = Math.max(1, Math.min(pages - 3, page - 1));
  const jump = (target, label, title) =>
    target < 1 || target > pages || target === page
      ? `<span ${target === page && target === label ? 'aria-current="page"' : ''}>${label}</span>`
      : `<a href="${folderLink(tab, target)}" aria-label="${title}">${label}</a>`;
  return `<nav class="mail-pages" aria-label="Páginas">${jump(1, '|‹', 'Primera página')}${jump(page - 1, '‹', 'Anterior')}
    ${Array.from({ length: Math.min(pages, 4) }, (_, i) => jump(start + i, start + i, 'Página ' + (start + i))).join('')}
    ${jump(page + 1, '›', 'Siguiente')}</nav>`;
}

export async function mailbox(root, { api, me, slug, key, esc, toast, get, refresh, handle }) {
  const { games, social } = get();
  if (slug === 'chats' || /^[a-f0-9]{20}$/.test(slug)) {
    root.innerHTML = `<div class="mail-shortcuts"><a href="#mensajes">${icon('back')} Volver al buzón</a>
      <a href="#configuracion/privacidad/comunicacion">${icon('settings')} Privacidad</a></div><div data-thread></div>`;
    chat(root.querySelector('[data-thread]'), {
      api,
      me,
      slug: slug === 'chats' ? '' : slug,
      esc,
      toast,
      games,
      refresh,
      handle,
    });
    return;
  }
  const tab = Object.hasOwn(folders, slug) ? slug : 'inbox';
  const sent = tab === 'sent',
    news = tab === 'news',
    archive = tab === 'archive';
  const hasActions = !sent && !news;
  let page = Math.max(1, Math.min(1e6, Number.isSafeInteger(Number(key)) ? Number(key) : 1));
  const heading = `<nav class="people-nav" aria-label="Bandejas">${Object.entries(folders)
    .map(([k, label]) => `<a href="${folderLink(k)}" ${k === tab ? 'aria-current="page"' : ''}>${label}</a>`)
    .join('')}</nav>`;
  function mail(r) {
    const g = games.find((g) => g.id === r.game);
    const text = [r.body, g?.title].filter(Boolean).join(' · ') || 'Juego compartido';
    return `<article class="mail-row ${r.read ? '' : 'is-unread'}">
      ${hasActions ? `<input type="checkbox" data-line="${r.id}" aria-label="Mensaje de ${esc(r.person.handle)}, ${stamp(r.stamp)}">` : ''}
      <a href="#mensajes/${r.person.id}">${face(r.person)}
      <span>${sent ? 'Para ' : ''}<strong>${markedName(r.person.handle, r.person)}</strong> <small>@${esc(r.person.handle)}</small></span>
      <time>${stamp(r.stamp)}</time><span>${esc(text)}</span></a></article>`;
  }
  function newsRows() {
    const visible = games.filter((g) => social.plays?.[g.id]?.mode === 'public');
    return visible
      .map((g) => {
        const events = (g.events || []).map((event) => event.title);
        if (g.silentVersion !== g.version && g.notes) events.push(g.notes);
        return events
          .map(
            (text) => `<article class="mail-row"><a href="#juego/${g.gameId || g.id}">
        ${imagen(g.icon, { ancho: '28px' })}<span><strong>${esc(g.title)}</strong></span>
        <small>${esc(g.author || '')}</small><span>${esc(text)}</span></a></article>`,
          )
          .join('');
      })
      .join('');
  }
  async function render() {
    root.setAttribute('aria-busy', 'true');
    const result = !news && me.chat ? await api('mailbox', { tab, page }) : { list: [], pages: 1, page: 1 };
    if (!root.isConnected) return;
    page = result.page;
    const rows = news ? newsRows() : result.list.map(mail).join('');
    const choose = hasActions && rows;
    const actions = choose
      ? `<label><input data-select-all type="checkbox">Todos</label>
      <button data-mail-action="${archive ? 'restore' : 'archive'}" disabled>${archive ? 'Restaurar' : 'Archivar'}</button>
      <button data-mail-action="read" disabled>Marcar como leído</button>
      <button data-mail-action="unread" disabled>Marcar como no leído</button>`
      : '';
    const empty = news
      ? 'No tienes noticias.'
      : !me.chat
        ? 'Activa el chat para hablar con los amigos que también lo permitan.'
        : archive
          ? 'No tienes mensajes archivados.'
          : sent
            ? 'Todavía no has enviado mensajes.'
            : 'No tienes mensajes en el buzón.';
    root.innerHTML = `<a class="mail-new btn" href="#mensajes/chats">${icon('message')} ${me.chat ? 'Chats' : 'Activar chat'}</a>${heading}
      <div class="mail-controls">${actions}${pager(tab, page, result.pages)}</div>
      <section class="mail-list">${
        rows ||
        `<div class="mail-empty">${empty}${!news && !me.chat ? ' <a href="#mensajes/chats">Activar chat</a>' : ''}</div>`
      }</section>
      ${!news && me.chat ? '<small class="mail-policy">Los mensajes entre amigos se conservan 30 días, incluidos los archivados. <button type="button" class="link" data-act="privacy">Quién puede leerlos</button></small>' : ''}`;
    root.removeAttribute('aria-busy');
    root.onchange = null;
    if (!choose) return;
    const all = root.querySelector('[data-select-all]'),
      checks = [...root.querySelectorAll('[data-line]')];
    const buttons = root.querySelectorAll('[data-mail-action]');
    const selected = () => checks.filter((item) => item.checked).map((item) => item.dataset.line);
    root.onchange = (e) => {
      if (e.target === all) for (const item of checks) item.checked = all.checked;
      const n = selected().length;
      all.checked = n === checks.length;
      all.indeterminate = n > 0 && !all.checked;
      for (const button of buttons) button.disabled = !n;
    };
    for (const button of buttons)
      button.onclick = () =>
        handle(async () => {
          const ids = selected();
          if (!ids.length) return;
          const result = await api('mailAction', { action: button.dataset.mailAction, ids });
          if (!root.isConnected) return;
          me.unread = result.unread;
          refresh();
          await render();
        });
  }
  try {
    await render();
  } catch {
    if (root.isConnected) {
      root.removeAttribute('aria-busy');
      root.innerHTML =
        heading + '<p>No se pudo cargar la bandeja. <button class="text-link">Reintentar</button></p>';
      root.querySelector('button').onclick = () => handle(render);
    }
  }
}

export function desktopChat({ get, api, esc, toast, refresh, error }) {
  const desktop = matchMedia('(min-width: 900px)');
  let dock, account, picker;
  const visible = () =>
    desktop.matches &&
    !document.body.classList.contains('playing') &&
    !document.querySelector('.page-mensajes [data-thread]');
  const handle = async (fn) => {
    try {
      await fn();
    } catch (e) {
      toast(error(e));
    }
  };
  function mount(el, id = '') {
    const current = get().social.profile;
    chat(el, {
      api,
      me: current,
      slug: id,
      esc,
      toast,
      games: get().games,
      refresh,
      handle,
      panel: true,
      active: () =>
        visible() &&
        el.isConnected &&
        !el.hidden &&
        !el.closest('.is-minimized') &&
        current === get().social.profile,
    });
  }
  function toggle(expanded, focus = false) {
    const me = get().social.profile;
    if (!me?.chat) {
      location.hash = '#mensajes/chats';
      return;
    }
    picker.hidden = !expanded;
    dock.querySelector('[data-chat-toggle]').setAttribute('aria-expanded', String(expanded));
    if (expanded && !picker.childElementCount) mount(picker);
    if (expanded && focus) picker.querySelector('input')?.focus();
  }
  function open(id) {
    if (!/^[a-f0-9]{20}$/.test(id)) return;
    let panel = dock.querySelector(`[data-window="${id}"]`);
    if (!panel) {
      const other = dock.querySelectorAll('[data-window]');
      if (other.length >= (window.innerWidth >= 1120 ? 2 : 1))
        (dock.querySelector('.is-minimized') || other[0]).remove();
      panel = document.createElement('section');
      panel.dataset.window = id;
      panel.className = 'dock-window';
      panel.innerHTML = `<div class="dock-controls">
        <button type="button" data-minimize-chat aria-label="Minimizar chat" aria-expanded="true">−</button>
        <a href="#mensajes/${id}" aria-label="Abrir en Mensajes">${icon('expand')}</a>
        <button type="button" data-close-chat aria-label="Cerrar chat">${icon('close')}</button></div>
        <div data-thread></div>`;
      const minimize = panel.querySelector('[data-minimize-chat]');
      minimize.onclick = () => {
        const mini = panel.classList.toggle('is-minimized');
        minimize.textContent = mini ? '+' : '−';
        minimize.setAttribute('aria-label', mini ? 'Restaurar chat' : 'Minimizar chat');
        minimize.setAttribute('aria-expanded', String(!mini));
        if (!mini) panel.querySelector('.composer input')?.focus({ preventScroll: true });
      };
      panel.querySelector('[data-close-chat]').onclick = () => {
        panel.remove();
        dock.querySelector('[data-chat-toggle]')?.focus();
      };
      dock.insertBefore(panel, dock.lastElementChild);
      mount(panel.querySelector('[data-thread]'), id);
    }
    if (panel.classList.contains('is-minimized')) panel.querySelector('[data-minimize-chat]').click();
    panel.querySelector('.composer input')?.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-direct],.dock-picker .threads-list a[href^="#mensajes/"]');
    if (
      e.defaultPrevented ||
      !link ||
      !dock ||
      !visible() ||
      !get().social.profile?.chat ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.button
    )
      return;
    e.preventDefault();
    open(link.dataset.direct || link.hash.split('/')[1]);
  });
  return function sync() {
    const { token, social } = get(),
      me = token && social.profile;
    if (!me?.handle || me.muted || account !== me || (!me.chat && !picker?.hidden)) {
      dock?.remove();
      dock = picker = null;
      account = null;
    }
    if (!me?.handle || me.muted) return;
    if (!dock) {
      account = me;
      dock = document.createElement('aside');
      dock.className = 'chat-dock';
      dock.setAttribute('aria-label', 'Chat con amigos');
      dock.innerHTML = `<section class="dock-overview">
        <div class="dock-bar"><button type="button" data-chat-toggle aria-expanded="false">Chat <span class="count-dot" data-unread hidden></span></button>
        <button type="button" data-start-chat aria-label="Nuevo chat"><svg viewBox="0 0 24 24" class="ico" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M13 4H4v16h16v-9M10 11l9-9 3 3-9 9H10Z"/></svg></button></div>
        <div class="dock-picker" hidden></div></section>`;
      document.body.append(dock);
      picker = dock.querySelector('.dock-picker');
      dock.querySelector('[data-chat-toggle]').onclick = () => toggle(picker.hidden);
      dock.querySelector('[data-start-chat]').onclick = () => toggle(true, true);
      dock.onkeydown = (e) => {
        if (e.key !== 'Escape') return;
        const panel = e.target.closest('.dock-window');
        if (panel) panel.remove();
        else if (!picker.hidden) toggle(false);
        dock.querySelector('[data-chat-toggle]').focus();
      };
    } else if (!picker.hidden) {
      const count = dock.querySelector('[data-unread]');
      if (count.textContent !== String(me.unread)) count.textContent = String(me.unread || '');
    }
  };
}
