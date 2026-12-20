import { request, uploadMedia, mediaUrl } from './api.js?v=3';
import { icon } from './icons.js?v=7';
import { escapeHtml as esc } from './accounts.js?v=2';

const format = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 1 });
const number = (value) => (Number.isFinite(value) ? format.format(value) : '—');
const clock = (n) => {
  if (!Number.isFinite(n)) return '—';
  const seconds = Math.round(n);
  if (seconds < 60) return seconds + ' s';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes + ' min ' + (seconds % 60) + ' s';
  return Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min';
};
const date = (d) =>
  new Date(d + 'T00:00:00Z').toLocaleDateString('es-MX', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const button = (act, text, cls = '') => `<button type="button" data-manage="${act}" class="${cls}">${text}</button>`;
const errorText = (e) =>
  e.publicMessage ||
  {
    400: 'Revisa el título, la descripción y el formato de cada archivo.',
    401: 'La sesión venció. Inicia sesión para continuar.',
    403: 'Esta cuenta no puede gestionar el juego.',
    404: 'Ya no está disponible el juego o uno de sus archivos.',
    409: 'Otra persona modificó la ficha. Copia tus cambios antes de recargar la versión publicada.',
    413: 'El archivo supera el límite permitido. Reduce el tamaño y vuelve a intentarlo.',
    415: 'Formato no compatible. Para vídeo utiliza MP4 con H.264 y audio AAC opcional.',
    422: 'No se pudo procesar este archivo. Comprueba el formato y las dimensiones.',
    429: 'Espera un momento antes de volver a intentarlo.',
  }[e.status] ||
  'No se pudo completar la solicitud. Revisa la conexión e inténtalo de nuevo.';

function ensure(valid, publicMessage) {
  if (!valid) throw Object.assign(new Error('invalid'), { publicMessage });
}

const images = 'image/jpeg,image/png,image/webp';
async function prepareImage(file, kind) {
  ensure(images.split(',').includes(file.type), 'Elige una imagen JPG, PNG o WebP.');
  const source = await createImageBitmap(file).catch(() => null);
  ensure(source, 'No pudimos abrir la imagen. Prueba con otra.');
  const out = document.createElement('canvas');
  try {
    const { width, height } = source;
    ensure(Math.min(width, height) >= 32, 'La imagen debe tener al menos 32 píxeles en cada lado.');
    const square = kind === 'icon';
    out.width = square ? 512 : 1280;
    out.height = square ? 512 : 720;
    const k = Math.max(out.width / width, out.height / height);
    const context = out.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, (out.width - width * k) / 2, (out.height - height * k) / 2, width * k, height * k);
  } finally {
    source.close();
  }
  const result = await new Promise((resolve) => out.toBlob(resolve, 'image/webp', 0.92));
  ensure(result && result.size <= 3 * 1024 * 1024, 'No se pudo preparar la imagen en el tamaño admitido.');
  return result;
}

async function checkVideo(file, url) {
  ensure(file.type === 'video/mp4' && file.size <= 8 * 1024 * 1024, 'El vídeo debe ser MP4 de hasta 8 MiB.');
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'metadata';
  try {
    const ok = await new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(false), 12000);
      const finish = (pass) => {
        clearTimeout(timeout);
        resolve(pass);
      };
      video.onloadedmetadata = () => finish(true);
      video.onerror = () => finish(false);
      video.src = url;
    });
    ensure(ok && video.duration > 0, 'No pudimos abrir el vídeo. Prueba con MP4 H.264 y audio AAC opcional.');
    ensure(video.duration <= 30, 'El vídeo debe durar 30 segundos o menos.');
    ensure(
      video.videoWidth > video.videoHeight && video.videoWidth <= 1280 && video.videoHeight <= 720,
      'Usa un vídeo horizontal de hasta 1280 × 720 píxeles.',
    );
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

export function creator(root, { game, token, listing = {}, original, tab, back, reload, toast }) {
  const stats = tab === 'estadisticas';
  const id = encodeURIComponent(game.gameId || game.id);
  const href = '#gestionar/' + id + '/';
  root.innerHTML = `<div class="creator-panel">
    <div class="cp-top">
      <a href="${esc(back || '#juego/' + id)}">${icon('back')}Ver juego</a>
      <div class="cp-tabs" role="navigation" aria-label="Panel del creador">
        <a href="${href}ficha" ${stats ? '' : 'aria-current="page"'}>${icon('settings')}Ficha</a>
        <a href="${href}estadisticas" ${stats ? 'aria-current="page"' : ''}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3v18h18M8 16v-4m5 4V5m5 11V9"/></svg>Estadísticas
        </a>
      </div>
    </div>
    <div class="cp-heading"><div><small>Panel del creador · ID ${esc(game.gameId || game.id)}</small><h1>${esc(listing?.title || game.title)}</h1></div>
      <div class="cp-toolbar"></div>
    </div>
    <div class="cp-content"></div>
  </div>`;
  const panel = root.querySelector('.creator-panel');
  if (stats) return analytics(panel, game.id, token);
  return editor(panel, { game, token, listing: listing || {}, original: original || game, reload, toast });
}

function editor(panel, { game, token, listing, original, reload, toast }) {
  const $ = (selector) => panel.querySelector(selector);
  const slug = game.id;
  const localUrls = new Set();
  function release(entry) {
    if (entry && localUrls.delete(entry.src)) URL.revokeObjectURL(entry.src);
  }
  function cleanup() {
    observer.disconnect();
    for (const url of localUrls) URL.revokeObjectURL(url);
    localUrls.clear();
  }
  const observer = new MutationObserver(() => {
    if (!panel.isConnected) cleanup();
  });
  observer.observe(panel.parentNode.parentNode || panel.parentNode, { childList: true, subtree: true });
  const source = (src) => ({ src: mediaUrl(src, slug) });
  const defaults = (original.covers?.length ? original.covers : [original.cover]).filter(Boolean);
  let picture,
    gallery,
    film,
    busy = false,
    outdated = false,
    changed = new Set();
  const upload = (id, name, mode = images, many = false) =>
    `<label class="cp-upload">${name}<input data-file="${id}" type="file" accept="${mode}" ${many ? 'multiple' : ''}></label>`;
  $('.cp-content').innerHTML = `<form class="cp-editor" method="post"><fieldset>
    <div class="cp-left">
      <section class="cp-card"><h2>Información del juego</h2>
        <label>Título <span data-count="title"></span>
          <input name="title" required maxlength="90" autocomplete="off"></label>
        <label>Descripción <span data-count="description"></span>
          <textarea name="description" required maxlength="2000" rows="6"></textarea></label>
      </section>
      <section class="cp-card">
        <div class="cp-row"><h2>Portadas</h2><small data-quantity></small></div>
        <p>La primera es la principal. Al subir imágenes se recortan al centro en 16:9. Elige hasta cinco archivos JPG, PNG o WebP.</p>
        <div class="cp-covers"></div>
        <div class="cp-controls">${upload('cover', 'Añadir portadas', images, true)}${button('covers', 'Usar originales')}</div>
        <small data-default-note>Al añadir la primera portada crearás una galería que sustituirá las originales.</small>
      </section>
    </div>
    <div class="cp-right">
      <section class="cp-card">
        <h2>Icono</h2>
        <div class="cp-icon"></div>
        <p>Se recorta al centro en formato cuadrado de 512 × 512. JPG, PNG o WebP.</p>
        <div class="cp-controls">${upload('icon', 'Cambiar icono')}${button('icon', 'Usar original')}</div>
      </section>
      <section class="cp-card"><h2>Vídeo</h2>
        <div class="cp-video"></div>
        <p>MP4 horizontal H.264, hasta 1280 × 720, 30 segundos y 8 MiB. Audio AAC opcional.</p>
        <div class="cp-controls">${upload('video', 'Elegir vídeo', 'video/mp4')}${button('video', 'Usar original')}</div>
      </section>
    </div>
    <div class="cp-actions">
      <div><p role="alert" hidden></p><p role="status"></p></div>
      ${button('reset', 'Descartar')}<button class="cp-primary" type="submit">Guardar cambios</button>
    </div>
  </fieldset></form>`;
  const form = $('form');
  const title = form.elements.title;
  const description = form.elements.description;
  const note = $('[role=status]'),
    error = $('[role=alert]');
  const tell = (message = '', invalid = false) => {
    error.hidden = !invalid;
    error.textContent = invalid ? message : '';
    note.textContent = invalid ? '' : message;
  };
  function summary() {
    $('[data-count=title]').textContent = title.value.length + ' / 90';
    $('[data-count=description]').textContent = description.value.length + ' / 2000';
    $('[data-preview-title]').textContent = title.value.trim() || 'Sin título';
    const dirty =
      changed.size ||
      title.value !== (listing.title || game.title) ||
      description.value !== (listing.description || game.description || '');
    form.querySelector('[type=submit]').disabled = outdated || !dirty;
    const resetButton = $('[data-manage=reset]');
    resetButton.disabled = !dirty && !outdated;
    resetButton.textContent = outdated ? 'Recargar ficha' : 'Descartar';
  }
  function draw() {
    const coverImages = gallery.length ? gallery.map((c) => c.src) : defaults;
    $('[data-quantity]').textContent = gallery.length ? gallery.length + ' / 5' : 'Originales';
    $('[data-default-note]').hidden = !!gallery.length;
    $('.cp-icon').innerHTML =
      `<img alt="Icono del juego" src="${esc(picture?.src || original.icon)}"><strong data-preview-title></strong>`;
    $('.cp-covers').innerHTML = coverImages
      .map(
        (url, i) => `<div>
      <img src="${esc(url)}" alt="Portada ${i + 1}">
      ${i === 0 ? '<span>Principal</span>' : ''}
      ${
        gallery.length
          ? `<div>
        <button type="button" data-manage="left-${i}" aria-label="Mover portada ${i + 1} a la izquierda" ${i ? '' : 'disabled'}>${icon('back')}</button>
        <button type="button" data-manage="right-${i}" aria-label="Mover portada ${i + 1} a la derecha" ${i < gallery.length - 1 ? '' : 'disabled'}>${icon('arrow')}</button>
        <button type="button" data-manage="remove-${i}" aria-label="Quitar portada ${i + 1}">${icon('close')}</button>
      </div>`
          : ''
      }
    </div>`,
      )
      .join('');
    const src = film?.src || original.video;
    if ($('.cp-video').dataset.source !== (src || '')) {
      $('.cp-video').dataset.source = src || '';
      $('.cp-video').innerHTML = src
        ? `<video src="${esc(src)}" preload="metadata" playsinline controls muted aria-label="Vídeo de presentación"></video>`
        : '<small>Sin vídeo</small>';
    }
    $('[data-manage=icon]').hidden = !picture;
    $('[data-manage=video]').hidden = !film;
    $('[data-manage=covers]').hidden = !gallery.length;
    $('[data-file=cover]').disabled = gallery.length >= 5;
    summary();
  }
  function reset() {
    release(picture);
    release(film);
    gallery?.forEach(release);
    picture = listing.icon ? source(listing.icon) : null;
    film = listing.video ? source(listing.video) : null;
    gallery = (listing.covers || []).map(source);
    title.value = listing.title || game.title;
    description.value = listing.description || game.description || '';
    changed.clear();
    outdated = false;
    draw();
  }
  function lock(value) {
    busy = value;
    $('fieldset').disabled = value;
    form.setAttribute('aria-busy', value);
  }
  reset();
  form.addEventListener('input', (e) => {
    if (e.target === title || e.target === description) {
      tell();
      summary();
    }
  });
  form.addEventListener('change', async (e) => {
    const input = e.target;
    const kind = input.dataset.file;
    if (!kind || busy || !input.files?.length) return;
    const files = [...input.files];
    input.value = '';
    const pending = [];
    lock(true);
    tell('Preparando vista previa…');
    try {
      ensure(
        kind !== 'cover' || files.length + gallery.length <= 5,
        'Puedes publicar hasta cinco portadas. Quita una antes de añadir otra.',
      );
      for (const file of files) {
        const blob = kind === 'video' ? file : await prepareImage(file, kind);
        if (!panel.isConnected) return;
        const entry = { file: blob, src: URL.createObjectURL(blob) };
        localUrls.add(entry.src);
        pending.push(entry);
        if (kind === 'video') await checkVideo(file, entry.src);
      }
      if (kind === 'icon') {
        release(picture);
        picture = pending[0];
        changed.add('icon');
      } else if (kind === 'video') {
        release(film);
        film = pending[0];
        changed.add('video');
      } else {
        gallery.push(...pending);
        changed.add('covers');
      }
      draw();
      tell('Vista previa lista. Guarda los cambios para publicarlos.');
    } catch (e) {
      pending.forEach(release);
      tell(errorText(e), true);
    } finally {
      lock(false);
    }
  });
  form.addEventListener('click', async (e) => {
    const action = e.target.closest('[data-manage]')?.dataset.manage;
    if (!action || busy) return;
    const [key, index] = action.split('-'),
      i = Number(index);
    tell();
    if (key === 'reset') {
      if (
        !confirm(
          outdated
            ? '¿Descartar tus cambios y cargar la última versión publicada?'
            : '¿Descartar los cambios de la ficha?',
        )
      )
        return;
      if (outdated) {
        lock(true);
        try {
          const updated = await reload();
          ensure(
            updated && updated.revision >= (listing.revision ?? 0),
            'No se pudo actualizar la ficha. Vuelve a intentarlo.',
          );
          listing = updated;
          $('h1').textContent = listing.title || game.title;
        } catch (e) {
          tell(errorText(e), true);
          return;
        } finally {
          lock(false);
        }
      }
      reset();
      return;
    }
    if (key === 'icon') {
      release(picture);
      picture = null;
      changed.add('icon');
    } else if (key === 'video') {
      release(film);
      film = null;
      changed.add('video');
    } else {
      if (key === 'covers') {
        gallery.forEach(release);
        gallery = [];
      } else if (key === 'remove') {
        release(gallery[i]);
        gallery.splice(i, 1);
      } else {
        const j = i + (key === 'left' ? -1 : 1);
        if (!gallery[i] || !gallery[j]) return;
        [gallery[i], gallery[j]] = [gallery[j], gallery[i]];
      }
      changed.add('covers');
    }
    draw();
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || outdated) return;
    const data = {
      op: 'editGame',
      game: slug,
      revision: listing.revision ?? 0,
      title: title.value.normalize('NFKC').trim(),
      description: description.value.normalize('NFKC').trim(),
    };
    if (!data.title || data.title.length > 90 || /["<>&\p{C}]/u.test(data.title)) {
      tell('Escribe un título de hasta 90 caracteres sin comillas dobles ni los símbolos <, > o &.', true);
      title.focus();
      return;
    }
    if (
      !data.description ||
      data.description.length > 2000 ||
      /[<>\p{C}]/u.test(data.description.replace(/\n/g, ''))
    ) {
      tell('Escribe una descripción de hasta 2000 caracteres sin los símbolos < o >.', true);
      description.focus();
      return;
    }
    lock(true);
    try {
      let count = 0;
      const send = async (entry, kind) => {
        if (!entry) return null;
        if (!entry.file) return entry.src;
        ensure(panel.isConnected, 'Se cerró el panel.');
        tell('Subiendo archivo ' + ++count + '…');
        const result = await uploadMedia(slug, kind, entry.file, token);
        const url = mediaUrl(result.url, slug);
        ensure(url, 'No se pudo validar el archivo subido.');
        return url;
      };
      if (changed.has('icon')) data.icon = await send(picture, 'icon');
      if (changed.has('covers')) {
        const urls = [];
        for (const item of gallery) urls.push(await send(item, 'cover'));
        data.covers = urls.length ? urls : null;
      }
      if (changed.has('video')) data.video = await send(film, 'video');
      if (!panel.isConnected) return;
      tell('Guardando ficha…');
      const result = await request('play', data, token);
      listing = result.listing;
      let refreshed = true;
      try {
        listing = (await reload()) || listing;
      } catch {
        refreshed = false;
      }
      if (!panel.isConnected) return;
      reset();
      $('h1').textContent = listing.title || game.title;
      const success = refreshed
        ? 'Cambios publicados.'
        : 'Cambios guardados. Vuelve a abrir la ficha para actualizar la vista.';
      tell(success);
      toast(success);
    } catch (e) {
      if (e.status === 409) {
        outdated = true;
        summary();
      }
      tell(errorText(e), true);
    } finally {
      lock(false);
    }
  });
  return cleanup;
}

const metrics = {
  sessions: 'Sesiones',
  launches: 'Intentos de inicio',
  seconds: 'Tiempo de juego',
  errors: 'Errores',
};
const duration = (metric, n) => (metric === 'seconds' ? clock(n) : number(n));
const value = (label, format, description = '') =>
  `<div><small>${label}</small><strong>${format}</strong>${description ? '<small>' + description + '</small>' : ''}</div>`;

function graph(rows, metric) {
  const points = rows.map((row) => row[metric]);
  if (!points.some(Number.isFinite)) return '<p class="cp-empty">Aún no hay datos para esta métrica.</p>';
  const max = Math.max(1, ...points.filter(Number.isFinite));
  const x = (i) => (rows.length === 1 ? 500 : (i * 1000) / (rows.length - 1));
  const y = (n) => 192 - (n / max) * 178;
  const pieces = [];
  let segment = [];
  const flush = () => {
    if (segment.length) {
      const path = segment.map(([a, b]) => a + ',' + b).join(' ');
      const begin = segment[0][0],
        end = segment.at(-1)[0];
      if (segment.length === 1)
        pieces.push(`<rect x="${begin - 4}" y="${segment[0][1] - 3}" width="8" height="6" fill="currentColor"/>`);
      else
        pieces.push(
          `<polygon points="${begin},192 ${path} ${end},192" fill="currentColor" opacity=".16"/><polyline points="${path}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`,
        );
    }
    segment = [];
  };
  points.forEach((n, i) => {
    if (Number.isFinite(n)) segment.push([x(i), y(n)]);
    else flush();
  });
  flush();
  return `<div class="cp-graph">
    <div><small>${duration(metric, max)}</small><small>0</small></div>
    <div><svg role="img" aria-label="${metrics[metric]} por día. Datos disponibles en la tabla inferior." viewBox="0 0 1000 200" preserveAspectRatio="none">
      <path d="M0 14H1000M0 58H1000M0 103H1000M0 147H1000M0 192H1000" stroke="currentColor" stroke-opacity=".25" vector-effect="non-scaling-stroke"/>
      ${pieces.join('')}
      ${rows.map((row, i) => `<rect fill="transparent" x="${x(i) - 500 / Math.max(1, rows.length - 1)}" width="${1000 / Math.max(1, rows.length - 1)}" height="200"><title>${date(row.day)} · ${duration(metric, row[metric])}</title></rect>`).join('')}
    </svg><div class="cp-row">${[...new Set([0, Math.floor(rows.length / 2), rows.length - 1])].map((i) => '<small>' + date(rows[i].day) + '</small>').join('')}</div></div>
  </div>`;
}

function csv(slug, days, rows) {
  const lines = rows.map((r) =>
    [r.day, ...Object.keys(metrics).map((key) => (Number.isFinite(r[key]) ? r[key] : ''))].join(','),
  );
  const blob = new Blob(['\uFEFFFecha UTC,Sesiones,Intentos de inicio,Segundos,Errores\r\n' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = slug + '-' + days + '-dias.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function analytics(panel, slug, token) {
  const $ = (q) => panel.querySelector(q);
  const ranges = [7, 30, 90];
  let days = 7,
    metric = 'sessions',
    daily = [],
    revision = 0;
  const content = $('.cp-content');
  $('.cp-toolbar').innerHTML = `<div role="group" aria-label="Periodo de estadísticas" class="cp-tabs">
    ${ranges.map((n) => `<button type="button" data-days="${n}">${n} días</button>`).join('')}
    </div>${button('refresh', icon('resetView') + 'Actualizar')}`;
  async function load() {
    const current = ++revision;
    daily = [];
    for (const b of panel.querySelectorAll('[data-days]'))
      b.setAttribute('aria-pressed', Number(b.dataset.days) === days);
    content.innerHTML = '<p class="cp-card" role="status">Cargando estadísticas…</p>';
    try {
      const result = await request('play', { op: 'analytics', game: slug, days }, token);
      if (!panel.isConnected || current !== revision) return;
      const t = result.totals;
      const since = /^\d{4}-\d\d-\d\d$/.test(result.trackingSince) ? date(result.trackingSince) : '';
      daily = result.daily.filter((r) => /^\d{4}-\d\d-\d\d$/.test(r.day));
      const samples = (n) => (t.samples > 0 && Number.isFinite(n) ? number(n) + ' de ' + number(t.samples) : '—');
      const stat = (label, n) => `<div class="cp-row"><span>${label}</span><b>${number(n)}</b></div>`;
      content.innerHTML = `<div class="cp-dashboard">
        <div class="cp-stats" aria-label="Resumen del juego">
          ${value('En línea', number(result.live), 'Ahora')}
          ${value('Visitas', number(result.visits), 'Histórico')}
          ${value('Sesiones', number(t.sessions), 'Últimos ' + days + ' días')}
          ${value('Tiempo de juego', clock(t.seconds), since && daily[0]?.day < result.trackingSince ? 'Desde el ' + since : 'Últimos ' + days + ' días')}
        </div>
        <section class="cp-card">
          <div class="cp-row"><h2>Actividad por día</h2>${button('csv', icon('download') + 'CSV')}</div>
          <div class="cp-tabs" role="group" aria-label="Métrica de la gráfica">${Object.entries(metrics)
            .map(([key, name]) => `<button type="button" data-metric="${key}">${name}</button>`)
            .join('')}</div>
          <div data-chart></div>
          <small>Fechas en UTC. Las sesiones cuentan partidas con actividad confirmada y el tiempo suma los intervalos activos.${since ? ' Los intentos de inicio, el tiempo y los errores se miden desde el ' + since + '.' : ''} Un guion indica que no hay medición.</small>
          <details><summary>Ver datos diarios</summary><div class="cp-scroll">
          <table><thead><tr><th>Fecha</th>${Object.values(metrics)
            .map((head) => '<th>' + head + '</th>')
            .join('')}</tr></thead>
          <tbody>${daily
            .slice()
            .reverse()
            .map(
              (row) =>
                `<tr><th scope="row">${row.day}</th>${Object.keys(metrics)
                  .map((key) => '<td>' + duration(key, row[key]) + '</td>')
                  .join('')}</tr>`,
            )
            .join('')}</tbody></table>
          </div></details>
        </section>
        <div class="cp-pair">
          <section class="cp-card"><h2>Rendimiento</h2>
            <small>${number(t.samples)} muestras en ${days} días</small>
            ${stat('FPS medios', t.fps)}
            ${stat('FPS bajos', t.low)}
            <div class="cp-row"><span>Menos de 30 FPS</span><b>${samples(t.under30)}</b></div>
            <div class="cp-row"><span>Desde móvil</span><b>${samples(t.mobile)}</b></div>
          </section>
          <section class="cp-card"><h2>Comunidad</h2><small>Acumulado del juego</small>
            ${stat('Favoritos', result.favorites)}${stat('Me gusta', result.up)}${stat('No me gusta', result.down)}
          </section>
        </div>
      </div>`;
      $('[data-manage=csv]').disabled = !daily.length;
      draw();
    } catch (e) {
      if (current === revision && panel.isConnected)
        content.innerHTML = `<div class="cp-card" role="alert">${esc(errorText(e))}${button('refresh', 'Reintentar')}</div>`;
    }
  }
  function draw() {
    for (const b of panel.querySelectorAll('[data-metric]'))
      b.setAttribute('aria-pressed', b.dataset.metric === metric);
    $('[data-chart]').innerHTML = graph(daily, metric);
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (ranges.includes(Number(d.days))) {
      days = Number(d.days);
      load();
    } else if (d.manage === 'refresh') load();
    else if (d.manage === 'csv') csv(slug, days, daily);
    else if (Object.hasOwn(metrics, d.metric)) {
      metric = d.metric;
      draw();
    }
  });
  await load();
}
