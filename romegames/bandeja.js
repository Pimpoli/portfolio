import { icon } from './icons.js?v=9';
import { imagen } from './imagen.js?v=2';
import { markedName } from './accounts.js?v=24';
import { face } from './friends.js?v=30';
import { paginaChats } from './chat.js?v=10';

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

export async function mailbox(root, { api, me, slug, key, esc, toast, get, refresh, handle, centro }) {
  const { games, social } = get();
  if (slug === 'chats' || /^[a-f0-9]{20}$/.test(slug)) {
    root.innerHTML = `<div class="mail-shortcuts"><a href="#mensajes">${icon('back')} Volver al buzón</a></div><div data-thread></div>`;
    paginaChats(root.querySelector('[data-thread]'), { slug, centro, get, api, toast, refresh, handle });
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
    const text = r.gift ? 'Regalo' : [r.body, g?.title].filter(Boolean).join(' · ') || 'Juego compartido';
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
