import { tr } from './idioma.js?v=1';
import { emojiList, imageUrl, plain } from './comunidad-comun.js?v=6';
import { imagen } from './imagen.js?v=3';
import { resaltar } from './texto.js?v=12';

const caraMas =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M13.5 3.2A9 9 0 1 0 20.8 10.5M18.5 2v7M15 5.5h7M8 14.5q4 4 8 0M9 9.5h.1M14.6 9.5h.1"/></svg>';
const responder =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5 4 10l5 5M4 10h10q6 0 6 8"/></svg>';
const bocadillo =
  '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M5 3h14q2 0 2 2v10q0 2-2 2h-7l-5 4v-4H5q-2 0-2-2V5q0-2 2-2Z"/></svg>';

const unidades = [
  [31536000, 'a'],
  [2592000, 'mo'],
  [604800, 'sem'],
  [86400, 'd'],
  [3600, 'h'],
  [60, 'min'],
];

// Tiempo corto como el de Roblox: 5min, 3h, 7mo
function hace(stamp) {
  const pasado = Date.now() / 1000 - stamp;
  const unidad = unidades.find(([largo]) => pasado >= largo);
  return unidad ? Math.floor(pasado / unidad[0]) + unidad[1] : tr`ahora`;
}

// La API guarda el texto en una sola linea, por eso las listas se sacan de sus marcas
function conFormato(texto) {
  const estilo = (t) => resaltar(t.trim());

  let siguiente = 1;
  const marcado = String(texto || '')
    .replace(/(^|\s)(\d{1,2})\. (?=\S)/g, (todo, antes, numero) => {
      if (Number(numero) !== siguiente) return todo;
      siguiente++;
      return '\n#';
    })
    .replace(/(^|\s)• /g, '\n•')
    .replace(/(^|\s)> /g, '\n>');
  if (siguiente === 2) return `<p>${estilo(texto)}</p>`;

  let html = '',
    abierta = '';
  for (const linea of marcado.split('\n')) {
    if (!linea.trim()) continue;
    const lista = linea[0] === '#' ? 'ol' : linea[0] === '•' ? 'ul' : '';
    if (abierta && abierta !== lista) html += `</${abierta}>`;
    if (lista && abierta !== lista) html += `<${lista}>`;
    abierta = lista;
    if (lista) html += `<li>${estilo(linea.slice(1))}</li>`;
    else html += linea[0] === '>' ? `<blockquote>${estilo(linea.slice(1))}</blockquote>` : `<p>${estilo(linea)}</p>`;
  }
  return html + (abierta ? `</${abierta}>` : '');
}

// La categoria abierta se recuerda al volver de una publicacion
const ultimaCategoria = {};

export function publicaciones({
  c,
  me,
  manage,
  inside,
  members,
  categories,
  topics,
  parte,
  path,
  action,
  btn,
  report,
  person,
  roleTag,
  when,
  esc,
  icon,
  msg,
}) {
  const categoryOf = (p) => (p.announcement ? 'announcements' : p.category || 'general');
  const categoryName = (id) =>
    categories.find((r) => r.id === id)?.name || (id === 'announcements' ? tr`Anuncios` : tr`General`);
  const choices = ['announcements', 'general', ...categories.map((g) => g.id)];
  const primera = topics.find((p) => !p.announcement);
  let abierta = ultimaCategoria[c?.id];
  if (!choices.includes(abierta)) abierta = primera ? categoryOf(primera) : categories[0]?.id || 'general';
  if (!choices.includes(abierta)) abierta = 'general';

  function elegir(id) {
    abierta = id;
    ultimaCategoria[c.id] = id;
  }

  const repliesOf = (post) => c.posts.filter((r) => r.parent === post.id).reverse();
  const score = (p) => Object.values(p.reactions || {}).reduce((a, b) => a + b, 0);
  const enlace = (post) => path('publicaciones/' + post.id);

  function localReactionsFor(postId) {
    try {
      return JSON.parse(localStorage.getItem('rg.postReact.' + c.id + '.' + postId) || '{}') || {};
    } catch {
      return {};
    }
  }

  function fotoDe(post) {
    if (!post.image || post.parent) return '';
    const [w, h] = post.imageSize || [];
    if (!w) return imagen(imageUrl(post.image));
    // Con su hueco ya guardado, para que nada salte al cargar. De alto, 360 como mucho
    const ancho = Math.round(Math.min(w, (360 * w) / h));
    return imagen(post.image, { forma: w / h, ancho: ancho + 'px', mas: `style="width:${ancho}px;aspect-ratio:${w}/${h}"` });
  }

  function reacciones(post) {
    const extra = localReactionsFor(post.id);
    const total = { ...(post.reactions || {}) };
    for (const [k, v] of Object.entries(extra.counts || {})) {
      if (!total[k] && v > 0) total[k] = v;
    }
    const mia = post.reaction || extra.mine || '';
    const puede = inside && !c.paused;
    const boton = ([k, simbolo, texto], numero = 0) =>
      `<button type="button" data-caction="react" data-value="${k}" data-target="${post.id}" aria-pressed="${mia === k}"
        title="${texto}${numero ? ' · ' + numero : ''}" ${puede ? '' : 'disabled'}>${simbolo}${numero > 1 ? `<span>${numero}</span>` : ''}</button>`;
    return (
      (puede
        ? `<details class="cg-emoji-menu"><summary aria-label="${tr`Añadir reacción`}" title="${tr`Reaccionar`}">${caraMas}</summary>
            <div class="cg-emoji-popover" role="group" aria-label="${tr`Reacciones`}">${emojiList.map((e) => boton(e)).join('')}</div></details>`
        : '') +
      emojiList
        .filter(([k]) => total[k] > 0 || mia === k)
        .map((e) => boton(e, total[e[0]] || 1))
        .join('')
    );
  }

  // modo: anuncio (Inicio), fila (listas), hilo (abierta) o comentario
  function postCard(post, modo = 'fila') {
    const author = members.find((p) => p.id === post.person.id);
    const respuestas = repliesOf(post).length;
    const foto = fotoDe(post);
    const titulo = !post.title
      ? ''
      : modo === 'hilo'
        ? `<h3>${esc(post.title)}</h3>`
        : `<h3><a href="${enlace(post)}">${esc(post.title)}</a></h3>`;
    return `<article class="cg-post cg-post-${modo}" data-post="${post.id}" data-modo="${modo}">
      <div class="cg-line">${person(post.person)}${author?.role === 'owner' ? roleTag(author) : ''}
        <small title="${when(post.stamp)}">· ${hace(post.stamp)}${author && author.role !== 'owner' ? ' ·' : ''}</small>
        ${author && author.role !== 'owner' ? roleTag(author) : ''}
        <details class="cg-menu"><summary aria-label="${tr`Opciones de publicación`}">•••</summary><div>
        ${manage && !post.parent ? action('highlightPost', post.announcement ? tr`Retirar de anuncios` : tr`Destacar como anuncio`, post.id, post.announcement ? '0' : '1') : ''}
        ${manage || post.person.id === me?.id ? btn('erasePost', tr`Borrar publicación`, post.id) : ''}${report('post', post.id)}</div></details></div>
      ${foto && `<div class="cg-post-media">${foto}</div>`}
      ${titulo}
      <div class="cg-post-text">${conFormato(post.body)}</div>
      <div class="cg-response">${reacciones(post)}
        ${modo === 'fila' ? `<a class="cg-reply-link" href="${enlace(post)}">${responder}${c.canPost ? tr`Responder` : tr`Respuestas`}${respuestas ? ` (${respuestas})` : ''}</a>` : ''}
      </div>
    </article>`;
  }

  function hilo(post) {
    const respuestas = repliesOf(post);
    const categoria = categoryOf(post);
    return `<section class="cg-block cg-thread">
      <nav class="cg-crumbs" aria-label="${tr`Ruta`}"><a href="${path('publicaciones')}" data-crumb="${esc(categoria)}">${esc(categoryName(categoria))}</a><span>›</span><b>${esc(post.title || tr`Publicación`)}</b></nav>
      ${postCard(post, 'hilo')}
      ${
        c.canPost
          ? `<form data-cform="forumPost" class="cg-comment-form"><input type="hidden" name="target" value="${post.id}">
              <textarea name="body" rows="1" maxlength="440" required aria-label="${tr`Escribe un comentario`}" placeholder="${tr`Escribe un comentario`}" data-comment data-resaltar></textarea>
              <button class="btn primary" disabled>${tr`Publicar`}</button></form>`
          : ''
      }
      <div class="cg-comments">${
        respuestas.map((r) => postCard(r, 'comentario')).join('') ||
        `<div class="cg-no-comments">${bocadillo}<b>${c.canPost ? tr`Escribe tu primer comentario` : tr`Todavía no hay comentarios`}</b>${c.canPost ? `<small>${tr`Sé la primera persona en iniciar una conversación`}</small>` : ''}</div>`
      }</div></section>`;
  }

  function composer(anuncio) {
    const opciones = [
      ...(c.canAnnounce ? [['announcements', tr`Anuncios`]] : []),
      ['general', tr`General`],
      ...categories.map((g) => [g.id, g.name]),
    ];
    let elegida = anuncio ? 'announcements' : abierta;
    if (elegida === 'announcements' && !c.canAnnounce) elegida = 'general';
    const formato = [
      ['bold', tr`Negrita`, `<b>B</b>`],
      ['italic', tr`Cursiva`, `<i>I</i>`],
      ['underline', tr`Subrayado`, `<u>U</u>`],
      ['strike', tr`Tachado`, `<s>S</s>`],
      ['code', tr`Código`, '&lt;/&gt;'],
      ['list', tr`Lista`, '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/></svg>'],
      ['numbers', tr`Lista numerada`, '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 6h10M10 12h10M10 18h10M4 4.500 5.500 4v5M3.800 14.500q3-1.500 1.800 1L3.800 19H6"/></svg>'],
      ['quote', tr`Cita`, '❞'],
    ];
    return `<section class="cg-block cg-compose-page"><form data-cform="richPost" class="form-ui">
      <h2>${anuncio ? tr`Crear anuncio` : tr`Crear publicación`}</h2>
      ${
        anuncio
          ? ''
          : `<div class="cg-composer-cats"><span>${tr`Categorías`}</span><div class="cg-filters">${opciones
              .map(
                ([id, name]) =>
                  `<button type="button" class="btn" data-pick-cat="${id}" aria-pressed="${id === elegida}">${esc(name)}</button>`,
              )
              .join('')}</div></div>`
      }
      <input type="hidden" name="chosenCategory" value="${esc(elegida)}">
      <label class="cg-counted-field"><span>${tr`Título de la publicación`}</span>
        <input name="title" placeholder="${tr`Título`}" maxlength="70" ${elegida === 'announcements' ? '' : 'required'} data-char-count>
        <small class="cg-counter">0/70</small></label>
      <div class="cg-counted-field"><span>${tr`Publicar contenido`}</span>
        <div class="cg-editor-shell">
          <div class="cg-format-bar" role="toolbar" aria-label="${tr`Formato de texto`}">
            ${formato.map(([id, titulo, dibujo]) => `<button type="button" data-fmt="${id}" title="${titulo}" aria-label="${titulo}">${dibujo}</button>`).join('')}
            <label class="cg-attach-img" title="${tr`Adjuntar imagen`}">
              <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2Zm-2 13 5-5 4 4 3-3 6 5M15.500 8.500h.1"/></svg>
              <input type="file" aria-label="${tr`Adjuntar imagen`}" accept="image/png,image/jpeg,image/webp" data-post-image></label>
          </div>
          <textarea rows="7" name="body" maxlength="440" required aria-label="${tr`Contenido`}" placeholder="${tr`Escribe algo...`}" data-char-count></textarea>
          <div class="cg-post-preview" data-post-preview hidden></div>
          <button type="button" class="cg-aa" data-caction="formatBar" aria-label="${tr`Mostrar u ocultar el formato`}">${tr`Aa`}</button>
        </div>
        <small class="cg-counter">0/440</small></div>
      <div class="cg-composer-actions"><button type="submit" class="btn primary" disabled>${tr`Publicar`}</button>
        <a class="btn" href="${path(anuncio ? '' : 'publicaciones')}">${tr`Cancelar`}</a></div>
    </form></section>`;
  }

  function anuncios() {
    const lista = topics.filter((p) => p.announcement).slice(0, 1);
    return `<section class="cg-block cg-ads"><div class="cg-line"><h2>${tr`Anuncios`}</h2>${c.canAnnounce ? `<a class="btn" href="${path('publicaciones/anunciar')}">${tr`Crear`}</a>` : ''}</div>
      ${lista.map((p) => postCard(p, 'anuncio')).join('') || msg(tr`Aún no hay anuncios.`)}
      <a class="cg-more-posts" href="${path('publicaciones')}" data-crumb="announcements"><span>${tr`Ver más publicaciones`}</span>${icon('next')}</a></section>`;
  }

  function principales() {
    const lista = topics
      .filter((p) => !p.announcement)
      .sort((a, b) => score(b) - score(a) || b.stamp - a.stamp)
      .slice(0, 3);
    return `<section class="cg-block cg-top-posts"><div class="cg-line"><h2>${tr`Principales publicaciones comunitarias`}</h2><a class="cg-more-link" href="${path('publicaciones')}">${tr`Ver todo →`}</a></div>
      <div class="cg-post-rows">${lista.map((p) => postCard(p)).join('') || msg(tr`Todavía no hay publicaciones comunitarias.`)}</div></section>`;
  }

  function foro() {
    if (parte === 'crear' && c.canPost) return composer(false);
    if (parte === 'anunciar' && c.canAnnounce) return composer(true);
    if (parte && !['crear', 'anunciar'].includes(parte)) {
      const post = topics.find((p) => p.id === parte);
      if (post) return hilo(post);
      return `<section class="cg-block">${msg(tr`Esta publicación ya no está disponible.`)}<a class="cg-more-link" href="${path('publicaciones')}">${tr`Volver a Publicaciones`}</a></section>`;
    }
    const [ads, ...resto] = choices.map((id) => action('forum', esc(categoryName(id)), id));
    return `<section class="cg-block cg-forum"><div class="cg-filters cg-forum-bar">
      ${ads}<i class="cg-bar-sep"></i>${resto.join('')}
      <button type="button" class="cg-icon-btn" data-caction="toggleSearch" aria-label="${tr`Buscar publicaciones`}" title="${tr`Buscar`}">${icon('search')}</button>
      <button type="button" class="cg-icon-btn" data-caction="toggleOrder" aria-label="${tr`Ordenar publicaciones`}" title="${tr`Ordenar`}">${icon('filter')}</button></div>
      <label hidden class="cg-search" data-forum-search>${icon('search')}<input data-query placeholder="${tr`Buscar por texto o autor`}" type="search" aria-label="${tr`Buscar por texto o autor`}"></label>
      <div class="cg-tools" hidden data-forum-sort><select aria-label="${tr`Ordenar publicaciones`}" data-order><option value="new">${tr`Recientes primero`}</option><option value="old">${tr`Antiguas primero`}</option><option value="top">${tr`Más reacciones`}</option></select></div>
      <div data-topics></div></section>`;
  }

  function topicList(term, order) {
    const ads = abierta === 'announcements';
    const lista = topics.filter(
      (p) => categoryOf(p) === abierta && plain([p.person.handle, p.title, p.body].join(' ')).includes(term),
    );
    if (order === 'old') lista.sort((a, b) => a.stamp - b.stamp);
    if (order === 'top') lista.sort((a, b) => score(b) - score(a));
    const puede = ads ? c.canAnnounce : c.canPost;
    return `<div class="cg-line"><h2>${esc(categoryName(abierta))}</h2>${puede ? `<a class="btn primary" href="${path(ads ? 'publicaciones/anunciar' : 'publicaciones/crear')}">${tr`Crear publicación`}</a>` : ''}</div>
      ${c.slow ? `<small>${tr`Modo lento activo · una publicación o respuesta cada ${c.slow / 60} minutos`}</small>` : ''}
      <div class="cg-post-rows">${lista.map((p) => postCard(p)).join('') || msg(term ? tr`Sin coincidencias.` : tr`Aún no hay publicaciones en esta categoría.`)}</div>`;
  }

  return { anuncios, principales, foro, topicList, postCard, localReactionsFor, elegir, abierta: () => abierta };
}
