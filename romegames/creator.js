import { region, tr } from './idioma.js?v=1';
import { request, uploadMedia, mediaUrl, robloxGameUrl } from './api.js?v=14';
import { icon } from './icons.js?v=9';
import { escapeHtml as esc } from './accounts.js?v=27';
import { previewProduct } from './items.js?v=25';
import { imagen, paraSubir } from './imagen.js?v=3';

const format = new Intl.NumberFormat(region, { maximumFractionDigits: 1 });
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
  new Date(d + 'T00:00:00Z').toLocaleDateString(region, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const button = (act, text, cls = '') =>
  `<button type="button" data-manage="${act}" class="${cls}">${text}</button>`;
const errorText = (e) =>
  e.publicMessage ||
  (e.code === 'words' && tr`El nombre tiene una palabra que no se permite aquí. Cámbiala y vuelve a guardar.`) ||
  {
    400: tr`Revisa el título, la descripción y el formato de cada archivo.`,
    401: tr`La sesión venció. Inicia sesión para continuar.`,
    403: tr`Esta cuenta no puede gestionar el juego.`,
    404: tr`Ya no está disponible el juego o uno de sus archivos.`,
    409: tr`Otra persona modificó la ficha. Copia tus cambios antes de recargar la versión publicada.`,
    413: tr`El archivo supera el límite permitido. Reduce el tamaño y vuelve a intentarlo.`,
    415: tr`Formato no compatible. Para vídeo utiliza MP4 con H.264 y audio AAC opcional.`,
    422: tr`No se pudo procesar este archivo. Comprueba el formato y las dimensiones.`,
    429: tr`Espera un momento antes de volver a intentarlo.`,
  }[e.status] ||
  tr`No se pudo completar la solicitud. Revisa la conexión e inténtalo de nuevo.`;

function ensure(valid, publicMessage) {
  if (!valid) throw Object.assign(new Error('invalid'), { publicMessage });
}

const images = 'image/jpeg,image/png,image/webp';
async function prepareImage(file, kind) {
  ensure(images.split(',').includes(file.type), tr`Elige una imagen JPG, PNG o WebP.`);
  const { archivo, ancho, alto } = await paraSubir(file, kind).catch(() => ({}));
  ensure(archivo, tr`No pudimos abrir la imagen. Prueba con otra.`);
  ensure(!ancho || Math.min(ancho, alto) >= 32, tr`La imagen debe tener al menos 32 píxeles en cada lado.`);
  ensure(archivo.size <= 8 * 1024 * 1024, tr`La imagen pesa más de 8 MiB. Prueba con otra más ligera.`);
  return { file: archivo, small: kind === 'icon' ? ancho < 512 : ancho < 1280 || alto < 720 };
}
const blurry = `<small>${tr`Esta imagen es pequeña y puede verse borrosa en pantallas grandes.`}</small>`;

async function checkVideo(file, url) {
  ensure(file.type === 'video/mp4' && file.size <= 8 * 1024 * 1024, tr`El vídeo debe ser MP4 de hasta 8 MiB.`);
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
    ensure(ok && video.duration > 0, tr`No pudimos abrir el vídeo. Prueba con MP4 H.264 y audio AAC opcional.`);
    ensure(video.duration <= 30, tr`El vídeo debe durar 30 segundos o menos.`);
    ensure(
      video.videoWidth > video.videoHeight && video.videoWidth <= 1280 && video.videoHeight <= 720,
      tr`Usa un vídeo horizontal de hasta 1280 × 720 píxeles.`,
    );
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

export function creator(root, { game, token, listing = {}, original, catalog = [], tab, back, reload, toast }) {
  const stats = tab === 'estadisticas';
  const thumbs = tab === 'miniaturas';
  const id = encodeURIComponent(game.gameId || game.id);
  const href = '#gestionar/' + id + '/';
  root.innerHTML = `<div class="creator-panel">
    <div class="cp-top">
      <a href="${esc(back || '#juego/' + id)}">${icon('back')}${tr`Ver juego`}</a>
      <div class="cp-tabs" role="navigation" aria-label="${tr`Panel del creador`}">
        <a href="${href}ficha" ${stats || thumbs ? '' : 'aria-current="page"'}>${icon('settings')}${tr`Ficha`}</a>
        <a href="${href}miniaturas" ${thumbs ? 'aria-current="page"' : ''}>${icon('build')}${tr`Miniaturas`}</a>
        <a href="${href}estadisticas" ${stats ? 'aria-current="page"' : ''}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3v18h18M8 16v-4m5 4V5m5 11V9"/></svg>${tr`Estadísticas`}
        </a>
      </div>
    </div>
    <div class="cp-heading"><div><small>${tr`Panel del creador · ID ${esc(game.gameId || game.id)}`}</small><h1>${esc(listing?.title || game.title)}</h1></div>
      <div class="cp-toolbar"></div>
    </div>
    <div class="cp-content"></div>
  </div>`;
  const panel = root.querySelector('.creator-panel');
  if (stats) return analytics(panel, game.id, token);
  if (thumbs) return thumbnails(panel, { game, token, catalog, reload, toast });
  return editor(panel, { game, token, listing: listing || {}, original: original || game, reload, toast });
}

const itemSlots = {
  cap: [tr`Cabeza`, -20, 12],
  back: [tr`Espalda`, 160, 12],
  jacket: [tr`Torso`, -12, 8],
  glasses: [tr`Rostro`, -15, 8],
};
const cameraSettings = {
  yaw: [tr`Giro`, -180, 180, '°'],
  pitch: [tr`Inclinación`, -80, 80, '°'],
  zoom: [tr`Zoom`, 65, 140, '%'],
};
function viewFrom(item, image) {
  const [, yaw, pitch] = Object.hasOwn(itemSlots, item.slot) ? itemSlots[item.slot] : itemSlots.cap;
  const view = { yaw, pitch, zoom: 100 };
  for (const [field, [, min, max]] of Object.entries(cameraSettings)) {
    const n = image?.[field];
    if (Number.isInteger(n) && n >= min && n <= max) view[field] = n;
  }
  return view;
}

function thumbnails(panel, { game, token, catalog, reload, toast }) {
  const $ = (selector) => panel.querySelector(selector);
  const products = (Array.isArray(catalog) ? catalog : [])
    .filter((i) => i?.game === game.id && typeof i.sku === 'string' && /^ugc[a-f0-9]{20}$/.test(i.sku))
    .map((item) => {
      const saved = viewFrom(item, item.thumbnail);
      const automatic = item.thumbnail?.auto !== false;
      return { item, saved, automatic, auto: automatic, view: { ...saved } };
    });
  if (!products.length) {
    $('.cp-content').innerHTML = `<section class="cp-card cp-no-products">${icon('build')}
      <h2>${tr`Este juego aún no tiene artículos`}</h2>
      <p>${tr`Publica ropa o accesorios con el juego. Aquí podrás elegir cómo se ve cada premio en el mercado y el inventario.`}</p>
      <a href="#crear">${tr`Guía para creadores ${icon('arrow')}`}</a></section>`;
    return;
  }
  const controls = Object.entries(cameraSettings)
    .map(
      ([field, [label, min, max]]) =>
        `<div class="cp-dial"><label for="cp-${field}">${label}</label><output for="cp-${field}"></output>
      <input id="cp-${field}" name="${field}" type="range" step="1" min="${min}" max="${max}"></div>`,
    )
    .join('');
  $('.cp-content').innerHTML = `<form class="cp-thumbs"><fieldset>
    <div class="cp-product">
      <label for="cp-product">${tr`Artículo`} <small data-current></small></label>
      <select id="cp-product" name="sku"></select>
      <button type="button" data-step="-1" aria-label="${tr`Artículo anterior`}">${icon('prev')}</button>
      <button type="button" data-step="1" aria-label="${tr`Artículo siguiente`}">${icon('next')}</button>
    </div>
    <section class="cp-card cp-live">
      <div class="cp-row"><h2>${tr`Vista previa`}</h2><span data-mode></span></div>
      <div class="cp-stage">
        <canvas data-thumbnail-preview width="384" height="384" aria-label="${tr`Vista previa del artículo`}"></canvas>
        <span data-loading role="status">${tr`Cargando modelo…`}</span>
      </div>
      <p data-instruction>${icon('orbit')} ${tr`Arrastra para girar e inclinar el artículo.`}</p>
      <div class="cp-fallback" hidden>
        <p>${tr`La vista en directo no está disponible. Puedes ajustar los valores y guardar la miniatura para ver el resultado.`}</p>
        <button type="button" data-retry>${tr`Reintentar`}</button>
      </div>
    </section>
    <section class="cp-card cp-camera">
      <div class="cp-sample"><canvas width="144" height="144" aria-hidden="true"></canvas>
        <div><small data-slot></small><h2 data-product-name></h2><a data-market>${tr`Ver en el mercado ${icon('external')}`}</a></div>
      </div>
      <div class="cp-row"><h2>${tr`Encuadre`}</h2>
        <button type="button" data-auto>${icon('resetView')} ${tr`Restaurar automática`}</button>
      </div>
      <div class="cp-angles" role="group" aria-label="${tr`Vistas rápidas`}">
        <button type="button" data-angle="0">${tr`Frente`}</button>
        <button type="button" data-angle="90">${tr`Perfil`}</button>
        <button type="button" data-angle="180">${tr`Espalda`}</button>
      </div>
      ${controls}
      <div class="cp-thumb-footer">
        <p role="status"></p><p role="alert" hidden></p>
        <div class="cp-controls"><button type="button" data-undo>${tr`Descartar`}</button>
          <button type="submit" class="cp-primary">${icon('check')} ${tr`Guardar miniatura`}</button>
        </div>
      </div>
    </section>
  </fieldset></form>`;
  const form = $('.cp-thumbs'),
    picker = form.elements.sku;
  const canvas = $('[data-thumbnail-preview]'),
    sample = $('.cp-sample canvas');
  const status = $('.cp-thumb-footer [role=status]'),
    error = $('.cp-thumb-footer [role=alert]');
  const fallback = $('.cp-fallback');
  let current,
    busy = false,
    drag,
    frame,
    painting = false,
    revision = 0;

  // Cada artículo conserva su propio borrador mientras el panel siga abierto.
  const changed = (entry) =>
    entry.auto !== entry.automatic ||
    Object.keys(cameraSettings).some((key) => entry.view[key] !== entry.saved[key]);
  products.forEach(({ item }) => picker.add(new Option(item.name, item.sku)));
  function sync(message = '') {
    const { view, auto } = current;
    const dirty = changed(current);
    error.hidden = true;
    const caption =
      message ||
      (dirty
        ? auto
          ? tr`Guarda para volver a la miniatura automática.`
          : tr`Hay cambios sin guardar en este artículo.`
        : tr`La miniatura se muestra en el mercado y el inventario.`);
    if (status.textContent !== caption) status.textContent = caption;
    const label = current.item.name + (dirty ? tr` · Sin guardar` : '');
    const option = picker.options[picker.selectedIndex];
    if (option.textContent !== label) option.textContent = label;
    $('[data-mode]').textContent = auto ? tr`Automática` : tr`Personalizada`;
    $('[data-mode]').dataset.mode = auto ? 'auto' : 'manual';
    $('[data-auto]').disabled = auto;
    $('[data-undo]').disabled = !dirty;
    $('[type=submit]').disabled = !dirty;
    for (const [key, [, min, max, suffix]] of Object.entries(cameraSettings)) {
      const range = form.elements[key];
      range.value = view[key];
      range.style.setProperty('--position', ((view[key] - min) * 100) / (max - min) + '%');
      range.setAttribute('aria-valuetext', view[key] + suffix);
      $('output[for="cp-' + key + '"]').textContent = view[key] + suffix;
    }
    for (const option of form.querySelectorAll('[data-angle]'))
      option.setAttribute('aria-pressed', String(view.yaw === Number(option.dataset.angle) && view.pitch === 0));
  }

  // Espera a que termine el dibujo anterior y agrupa los movimientos de cada fotograma.
  function schedule() {
    revision++;
    if (!frame && !painting && fallback.hidden) frame = requestAnimationFrame(draw);
  }
  async function draw() {
    frame = null;
    if (!panel.isConnected) return;
    painting = true;
    const target = current,
      version = revision;
    try {
      await previewProduct(canvas, target.item.sku, { ...target.view });
    } catch {
      if (panel.isConnected && target === current) {
        fallback.hidden = false;
        $('[data-instruction]').hidden = true;
      }
    } finally {
      painting = false;
      if (panel.isConnected) {
        if (revision !== version && fallback.hidden) {
          if (target !== current) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
          schedule();
        } else {
          $('[data-loading]').hidden = true;
          const context = sample.getContext('2d');
          context?.clearRect(0, 0, sample.width, sample.height);
          context?.drawImage(canvas, 0, 0, sample.width, sample.height);
        }
      }
    }
  }
  function select() {
    drag = null;
    const index = picker.selectedIndex;
    current = products[index];
    $('[data-current]').textContent = `${index + 1} de ${products.length}`;
    $('[data-step="-1"]').disabled = index === 0;
    $('[data-step="1"]').disabled = index === products.length - 1;
    $('[data-product-name]').textContent = current.item.name;
    $('[data-slot]').textContent = itemSlots[current.item.slot]?.[0] || tr`Accesorio`;
    $('[data-market]').href = '#mercado/' + current.item.sku;
    canvas.setAttribute('aria-label', tr`Vista previa de ${current.item.name}`);
    canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    sample.getContext('2d')?.clearRect(0, 0, sample.width, sample.height);
    $('[data-loading]').hidden = false;
    $('[data-instruction]').hidden = false;
    fallback.hidden = true;
    sync();
    schedule();
  }
  function change(view, auto = false) {
    current.view = view;
    current.auto = auto;
    sync();
    schedule();
  }
  picker.onchange = select;
  for (const step of form.querySelectorAll('[data-step]'))
    step.onclick = () => {
      picker.selectedIndex += Number(step.dataset.step);
      select();
    };
  for (const angle of form.querySelectorAll('[data-angle]'))
    angle.onclick = () => change({ ...current.view, yaw: Number(angle.dataset.angle), pitch: 0 });
  for (const key of Object.keys(cameraSettings))
    form.elements[key].oninput = (e) => change({ ...current.view, [key]: Number(e.target.value) });
  $('[data-auto]').onclick = () => change(viewFrom(current.item), true);
  $('[data-undo]').onclick = () => change({ ...current.saved }, current.automatic);
  $('[data-retry]').onclick = select;
  canvas.onpointerdown = (event) => {
    if (busy || drag || event.button !== 0 || !fallback.hidden) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      view: current.view,
      size: Math.max(1, canvas.getBoundingClientRect().width),
    };
  };
  canvas.onpointermove = (event) => {
    if (!drag || event.pointerId !== drag.id || busy) return;
    let yaw = Math.round(drag.view.yaw + ((event.clientX - drag.x) * 360) / drag.size);
    if (yaw < -180 || yaw > 180) yaw = ((((yaw + 180) % 360) + 360) % 360) - 180;
    const pitch = Math.max(
      -80,
      Math.min(80, Math.round(drag.view.pitch + ((event.clientY - drag.y) * 160) / drag.size)),
    );
    if (yaw !== current.view.yaw || pitch !== current.view.pitch) change({ ...current.view, yaw, pitch });
  };
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      () => {
        drag = null;
      };
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (busy || !changed(current)) return;
    busy = true;
    drag = null;
    form.querySelector('fieldset').disabled = true;
    form.setAttribute('aria-busy', 'true');
    error.hidden = true;
    status.textContent = tr`Guardando miniatura…`;
    try {
      const view = current.auto ? null : { ...current.view };
      const { thumbnail } = await request(
        'play',
        { op: 'thumbnail', game: game.id, sku: current.item.sku, view },
        token,
      );
      current.saved = viewFrom(current.item, thumbnail);
      current.automatic = thumbnail.auto;
      current.view = { ...current.saved };
      current.auto = current.automatic;
      let message = current.auto ? tr`Miniatura automática restaurada.` : tr`Miniatura guardada.`;
      try {
        await reload();
      } catch {
        message = tr`Miniatura guardada. Recarga el juego para ver los cambios.`;
      }
      if (panel.isConnected) {
        if (fallback.hidden) schedule();
        else select(); // Al recargar, la miniatura publicada ya tiene una URL nueva.
        sync(message);
        toast(message);
      }
    } catch (e) {
      status.textContent = '';
      error.hidden = false;
      error.textContent =
        {
          400: tr`Revisa los valores del encuadre.`,
          404: tr`Este artículo ya no está disponible.`,
          503: tr`No se pudo generar la miniatura. Inténtalo de nuevo más tarde.`,
        }[e.status] || errorText(e);
    } finally {
      busy = false;
      form.querySelector('fieldset').disabled = false;
      form.removeAttribute('aria-busy');
    }
  };
  select();
}

function editor(panel, { game, token, listing, original, reload, toast }) {
  const $ = (selector) => panel.querySelector(selector);
  const slug = game.id;
  const localUrls = new Set();
  const lifetime = new AbortController();
  function release(entry) {
    if (entry && localUrls.delete(entry.src)) URL.revokeObjectURL(entry.src);
  }
  function cleanup() {
    lifetime.abort();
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
      <section class="cp-card"><h2>${tr`Información del juego`}</h2>
        <label>${tr`Título`} <span data-count="title"></span>
          <input name="title" required maxlength="90" autocomplete="off"></label>
        <label>${tr`Descripción`} <span data-count="description"></span>
          <textarea name="description" required maxlength="2000" rows="6"></textarea></label>
      </section>
      <section class="cp-card">
        <div class="cp-row"><h2>Roblox</h2><small>${tr`Opcional`}</small></div>
        <label>${tr`Enlace público del juego`}
          <input name="robloxUrl" type="url" maxlength="1024" autocomplete="off" autocapitalize="none"
            spellcheck="false" placeholder="${tr`https://www.roblox.com/games/123456789`}" aria-describedby="roblox-hint"></label>
        <p id="roblox-hint">${tr`Al guardar el enlace, la ficha mostrará «Jugar en Roblox». Si importas las imágenes, podrás revisar el nuevo icono y la portada principal antes de guardar.`}</p>
        <div class="cp-controls">
          ${button('import', tr`${icon('link')}Importar icono y portada`)}
          ${button('unlink', tr`Quitar enlace`)}
        </div>
        <small data-import-note aria-live="polite" hidden></small>
      </section>
      <section class="cp-card">
        <div class="cp-row"><h2>${tr`Portadas`}</h2><small data-quantity></small></div>
        <p>${tr`La primera es la principal. Se recortan al centro en 16:9 y se ven mejor desde 1920 × 1080. Elige hasta cinco archivos JPG, PNG o WebP.`}</p>
        <div class="cp-covers"></div>
        <div class="cp-controls">${upload('cover', tr`Añadir portadas`, images, true)}${button('covers', tr`Usar originales`)}</div>
        <div data-small-cover hidden>${blurry}</div>
        <small data-default-note>${tr`Al añadir la primera portada crearás una galería que sustituirá las originales.`}</small>
      </section>
    </div>
    <div class="cp-right">
      <section class="cp-card">
        <h2>${tr`Icono`}</h2>
        <div class="cp-icon"></div>
        <p>${tr`Se recorta al centro en cuadrado y se ve mejor desde 1024 × 1024. JPG, PNG o WebP.`}</p>
        <div data-small-icon hidden>${blurry}</div>
        <div class="cp-controls">${upload('icon', tr`Cambiar icono`)}${button('icon', tr`Usar original`)}</div>
      </section>
      <section class="cp-card"><h2>${tr`Vídeo`}</h2>
        <div class="cp-video"></div>
        <p>${tr`MP4 horizontal H.264, hasta 1280 × 720, 30 segundos y 8 MiB. Audio AAC opcional.`}</p>
        <div class="cp-controls">${upload('video', tr`Elegir vídeo`, 'video/mp4')}${button('video', tr`Usar original`)}</div>
      </section>
    </div>
    <div class="cp-actions">
      <div><p role="alert" hidden></p><p role="status"></p></div>
      ${button('reset', tr`Descartar`)}<button class="cp-primary" type="submit">${tr`Guardar cambios`}</button>
    </div>
  </fieldset></form>`;
  const form = $('form');
  const title = form.elements.title;
  const description = form.elements.description;
  const roblox = form.elements.robloxUrl;
  const savedUrl = () => robloxGameUrl(Object.hasOwn(listing, 'robloxUrl') ? listing.robloxUrl : original.robloxUrl);
  const invalidUrl = tr`Pega el enlace de la página del juego, por ejemplo https://www.roblox.com/games/123456789.`;
  const importNote = (message = '') => {
    $('[data-import-note]').hidden = !message;
    $('[data-import-note]').textContent = message;
  };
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
    $('[data-preview-title]').textContent = title.value.trim() || tr`Sin título`;
    const url = robloxGameUrl(roblox.value);
    roblox.setCustomValidity(roblox.value.trim() && !url ? invalidUrl : '');
    $('[data-manage=import]').disabled = !roblox.value.trim() || outdated;
    $('[data-manage=unlink]').hidden = !roblox.value.trim();
    const dirty =
      changed.size ||
      roblox.value.trim() !== savedUrl() ||
      title.value !== (listing.title || game.title) ||
      description.value !== (listing.description || game.description || '');
    form.querySelector('[type=submit]').disabled = outdated || !dirty;
    const resetButton = $('[data-manage=reset]');
    resetButton.disabled = !dirty && !outdated;
    resetButton.textContent = outdated ? tr`Recargar ficha` : tr`Descartar`;
  }
  function draw() {
    const coverImages = gallery.length ? gallery.map((c) => c.src) : defaults;
    $('[data-quantity]').textContent = gallery.length ? gallery.length + ' / 5' : tr`Originales`;
    $('[data-default-note]').hidden = !!gallery.length;
    $('[data-small-cover]').hidden = !gallery.some((c) => c.small);
    $('[data-small-icon]').hidden = !picture?.small;
    $('.cp-icon').innerHTML =
      `${imagen(picture?.src || original.icon, { ancho: '128px', alt: tr`Icono del juego` })}<strong data-preview-title></strong>`;
    $('.cp-covers').innerHTML = coverImages
      .map(
        (url, i) => `<div>
      ${imagen(url, { forma: 16 / 9, ancho: '320px', alt: tr`Portada ${i + 1}` })}
      ${i === 0 ? `<span>${tr`Principal@@portada`}</span>` : ''}
      ${
        gallery.length
          ? `<div>
        <button type="button" data-manage="left-${i}" aria-label="${tr`Mover portada ${i + 1} a la izquierda`}" ${i ? '' : 'disabled'}>${icon('back')}</button>
        <button type="button" data-manage="right-${i}" aria-label="${tr`Mover portada ${i + 1} a la derecha`}" ${i < gallery.length - 1 ? '' : 'disabled'}>${icon('arrow')}</button>
        <button type="button" data-manage="remove-${i}" aria-label="${tr`Quitar portada ${i + 1}`}">${icon('close')}</button>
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
        ? `<video src="${esc(src)}" preload="metadata" playsinline controls muted aria-label="${tr`Vídeo de presentación`}"></video>`
        : `<small>${tr`Sin vídeo`}</small>`;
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
    roblox.value = savedUrl();
    importNote();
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
    if (e.target === title || e.target === description || e.target === roblox) {
      if (e.target === roblox) importNote();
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
    tell(tr`Preparando vista previa…`);
    try {
      ensure(
        kind !== 'cover' || files.length + gallery.length <= 5,
        tr`Puedes publicar hasta cinco portadas. Quita una antes de añadir otra.`,
      );
      for (const file of files) {
        const entry = kind === 'video' ? { file } : await prepareImage(file, kind);
        if (!panel.isConnected) return;
        entry.src = URL.createObjectURL(entry.file);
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
      tell(tr`Vista previa lista. Guarda los cambios para publicarlos.`);
    } catch (e) {
      pending.forEach(release);
      tell(errorText(e), true);
    } finally {
      lock(false);
    }
  });
  async function importRoblox() {
    const url = robloxGameUrl(roblox.value);
    if (!url) return roblox.reportValidity();
    lock(true);
    importNote(tr`Buscando imágenes en Roblox…`);
    try {
      const result = await request('media/' + encodeURIComponent(slug) + '/roblox', { robloxUrl: url }, token, lifetime.signal);
      if (!panel.isConnected) return;
      ensure(result.robloxUrl === url, tr`El enlace de la respuesta no coincide con el juego.`);
      // La vista previa es privada. Al guardar solo se envían las rutas de ROME Games.
      function image(path, src) {
        if (!path) return null;
        const media = mediaUrl(path, slug);
        ensure(/\.(png|webp)$/.test(media) && typeof src === 'string' && /^data:image\/(?:png|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(src),
          tr`No se pudo validar la imagen recibida.`);
        return { src, media };
      }
      const importedIcon = image(result.icon, result.preview?.icon);
      const cover = image(result.covers?.[0], result.preview?.covers?.[0]);
      ensure(importedIcon || cover, tr`Roblox no devolvió imágenes disponibles.`);
      if (importedIcon) {
        release(picture);
        picture = importedIcon;
        changed.add('icon');
      }
      if (cover) {
        const duplicate = gallery.findIndex((entry) => (entry.media || entry.src) === cover.media);
        if (duplicate >= 0) gallery.splice(duplicate, 1);
        else if (gallery.length) release(gallery.shift());
        gallery.unshift(cover);
        changed.add('covers');
      }
      roblox.value = url;
      draw();
      const status = importedIcon && cover ? tr`Icono y portada listos.`
        : cover ? tr`Portada lista. Se conserva el icono anterior.` : tr`Icono listo. Se conserva la portada anterior.`;
      importNote(tr`${status} Guarda los cambios para publicarlos.`);
    } catch (e) {
      if (!panel.isConnected) return;
      const message = {
        400: invalidUrl,
        422: tr`Este juego no tiene imágenes públicas disponibles en Roblox.`,
        502: tr`No se pudo conectar con Roblox. Puedes guardar solo el enlace e importar las imágenes más tarde.`,
      }[e.status] || errorText(e);
      importNote(message);
    } finally {
      lock(false);
    }
  }
  form.addEventListener('click', async (e) => {
    const action = e.target.closest('[data-manage]')?.dataset.manage;
    if (!action || busy) return;
    const [key, index] = action.split('-'),
      i = Number(index);
    tell();
    if (key === 'import') return importRoblox();
    if (key === 'unlink') {
      roblox.value = '';
      summary();
      importNote(tr`Al guardar se quitará el enlace. Las imágenes se conservarán.`);
      roblox.focus();
      return;
    }
    if (key === 'reset') {
      if (
        !confirm(
          outdated
            ? tr`¿Descartar tus cambios y cargar la última versión publicada?`
            : tr`¿Descartar los cambios de la ficha?`,
        )
      )
        return;
      if (outdated) {
        lock(true);
        try {
          const updated = await reload();
          ensure(
            updated && updated.revision >= (listing.revision ?? 0),
            tr`No se pudo actualizar la ficha. Vuelve a intentarlo.`,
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
    if (roblox.value.trim() !== savedUrl()) {
      const url = robloxGameUrl(roblox.value);
      if (roblox.value.trim() && !url) return roblox.reportValidity();
      data.robloxUrl = url || null;
    }
    if (!data.title || data.title.length > 90 || /["<>&\p{C}]/u.test(data.title)) {
      tell(tr`Escribe un título de hasta 90 caracteres sin comillas dobles ni los símbolos <, > o &.`, true);
      title.focus();
      return;
    }
    if (
      !data.description ||
      data.description.length > 2000 ||
      /[<>\p{C}]/u.test(data.description.replace(/\n/g, ''))
    ) {
      tell(tr`Escribe una descripción de hasta 2000 caracteres sin los símbolos < o >.`, true);
      description.focus();
      return;
    }
    lock(true);
    try {
      let count = 0;
      const send = async (entry, kind) => {
        if (!entry) return null;
        if (!entry.file) return entry.media || entry.src;
        ensure(panel.isConnected, tr`Se cerró el panel.`);
        tell(tr`Subiendo archivo ${++count}…`);
        const result = await uploadMedia(slug, kind, entry.file, token);
        const url = mediaUrl(result.url, slug);
        ensure(url, tr`No se pudo validar el archivo subido.`);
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
      tell(tr`Guardando ficha…`);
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
        ? tr`Cambios publicados.`
        : tr`Cambios guardados. Vuelve a abrir la ficha para actualizar la vista.`;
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
  sessions: tr`Sesiones`,
  launches: tr`Intentos de inicio`,
  seconds: tr`Tiempo de juego`,
  errors: tr`Errores`,
};
const duration = (metric, n) => (metric === 'seconds' ? clock(n) : number(n));
const value = (label, format, description = '') =>
  `<div><small>${label}</small><strong>${format}</strong>${description ? '<small>' + description + '</small>' : ''}</div>`;

function graph(rows, metric) {
  const points = rows.map((row) => row[metric]);
  if (!points.some(Number.isFinite)) return `<p class="cp-empty">${tr`Aún no hay datos para esta métrica.`}</p>`;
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
    <div><svg role="img" aria-label="${tr`${metrics[metric]} por día. Datos disponibles en la tabla inferior.`}" viewBox="0 0 1000 200" preserveAspectRatio="none">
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
  const blob = new Blob(
    [tr`\uFEFFFecha UTC,Sesiones,Intentos de inicio,Segundos,Errores\r\n${lines.join('\r\n')}`],
    {
      type: 'text/csv;charset=utf-8',
    },
  );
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
  $('.cp-toolbar').innerHTML = `<div role="group" aria-label="${tr`Periodo de estadísticas`}" class="cp-tabs">
    ${ranges.map((n) => `<button type="button" data-days="${n}">${tr`${n} días`}</button>`).join('')}
    </div>${button('refresh', tr`${icon('resetView')}Actualizar`)}`;
  async function load() {
    const current = ++revision;
    daily = [];
    for (const b of panel.querySelectorAll('[data-days]'))
      b.setAttribute('aria-pressed', Number(b.dataset.days) === days);
    content.innerHTML = `<p class="cp-card" role="status">${tr`Cargando estadísticas…`}</p>`;
    try {
      const result = await request('play', { op: 'analytics', game: slug, days }, token);
      if (!panel.isConnected || current !== revision) return;
      const t = result.totals;
      const since = /^\d{4}-\d\d-\d\d$/.test(result.trackingSince) ? date(result.trackingSince) : '';
      daily = result.daily.filter((r) => /^\d{4}-\d\d-\d\d$/.test(r.day));
      const samples = (n) => (t.samples > 0 && Number.isFinite(n) ? tr`${number(n)} de ${number(t.samples)}` : '—');
      const stat = (label, n) => `<div class="cp-row"><span>${label}</span><b>${number(n)}</b></div>`;
      content.innerHTML = `<div class="cp-dashboard">
        <div class="cp-stats" aria-label="${tr`Resumen del juego`}">
          ${value(tr`En línea`, number(result.live), tr`Ahora`)}
          ${value(tr`Visitas`, number(result.visits), tr`Histórico`)}
          ${value(tr`Sesiones`, number(t.sessions), tr`Últimos ${days} días`)}
          ${value(tr`Tiempo de juego`, clock(t.seconds), since && daily[0]?.day < result.trackingSince ? tr`Desde el ${since}` : tr`Últimos ${days} días`)}
        </div>
        <section class="cp-card">
          <div class="cp-row"><h2>${tr`Actividad por día`}</h2>${button('csv', icon('download') + 'CSV')}</div>
          <div class="cp-tabs" role="group" aria-label="${tr`Métrica de la gráfica`}">${Object.entries(metrics)
            .map(([key, name]) => `<button type="button" data-metric="${key}">${name}</button>`)
            .join('')}</div>
          <div data-chart></div>
          <small>${tr`Fechas en UTC. Las sesiones cuentan partidas con actividad confirmada y el tiempo suma los intervalos activos.${since ? tr` Los intentos de inicio, el tiempo y los errores se miden desde el ${since}.` : ''} Un guion indica que no hay medición.`}</small>
          <details><summary>${tr`Ver datos diarios`}</summary><div class="cp-scroll">
          <table><thead><tr><th>${tr`Fecha`}</th>${Object.values(metrics)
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
          <section class="cp-card"><h2>${tr`Rendimiento`}</h2>
            <small>${tr`${number(t.samples)} muestras en ${days} días`}</small>
            ${stat(tr`FPS medios`, t.fps)}
            ${stat(tr`FPS bajos`, t.low)}
            <div class="cp-row"><span>${tr`Menos de 30 FPS`}</span><b>${samples(t.under30)}</b></div>
            <div class="cp-row"><span>${tr`Desde móvil`}</span><b>${samples(t.mobile)}</b></div>
          </section>
          <section class="cp-card"><h2>${tr`Comunidad`}</h2><small>${tr`Acumulado del juego`}</small>
            ${stat(tr`Favoritos`, result.favorites)}${stat(tr`Me gusta@@cuenta`, result.up)}${stat(tr`No me gusta@@cuenta`, result.down)}
          </section>
        </div>
      </div>`;
      $('[data-manage=csv]').disabled = !daily.length;
      draw();
    } catch (e) {
      if (current === revision && panel.isConnected)
        content.innerHTML = `<div class="cp-card" role="alert">${esc(errorText(e))}${button('refresh', tr`Reintentar`)}</div>`;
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
