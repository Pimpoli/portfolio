const base = 'https://140-82-29-142.sslip.io/romegames-api/';
export const objectImage = (sku, hash) =>
  /^ugc[a-f0-9]{20}$/.test(sku) && /^[a-f0-9]{64}$/.test(hash)
    ? `${base}media/objects/${sku}/${hash}.webp`
    : '';
export const application = '1233053218964111431';

export async function request(path, body, token, signal) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  // El lanzamiento puede esperar hasta que el usuario salga o reintente.
  if (signal) return fetchJson(path, body, headers, signal);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    return await fetchJson(path, body, headers, controller.signal);
  } catch (error) {
    if (controller.signal.aborted) throw new DOMException('Tiempo de espera agotado', 'TimeoutError');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson(path, body, headers, signal) {
  // Con ?fotos=1 las imágenes de comunidades llegan como dirección y no en base64
  const response = await fetch(base + path + (path === 'social' ? '?fotos=1' : ''), {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    keepalive: (path === 'play' && body?.op === 'pulse' && body.paused === true) ||
      (path === 'social' && body?.op === 'avatar'),
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal,
  });
  if (!response.ok) {
    const error = Object.assign(new Error('API'), { status: response.status });
    if (response.status === 403 || response.status === 409) {
      const body = await response.json().catch(() => null);
      if (['reserved', 'invite', 'taken', 'words', 'chat', 'sancion'].includes(body?.error)) error.code = body.error;
      if (path === 'admin' || path === 'sancion' || /^(gift|insufficient|price|already|balance)_/.test(body?.error)) error.code = body?.error;
      if (path === 'social' && response.status === 409 &&
          ['friend_limit', 'peer_friend_limit'].includes(body?.error)) {
        error.code = body.error;
        if (body.error === 'friend_limit' && [50, 100].includes(body.friendLimit))
          error.friendLimit = body.friendLimit;
      }
    }
    throw error;
  }
  return response.json();
}

export function authorize() {
  const nonce = crypto.randomUUID();
  sessionStorage.setItem('rg.oauth', JSON.stringify({ nonce, route: location.hash, start: Date.now() }));
  const params = new URLSearchParams({
    client_id: application,
    redirect_uri: 'https://pimpolidev.com/romegames/discord/',
    response_type: 'token',
    scope: 'identify',
    state: nonce,
  });
  location.assign('https://discord.com/oauth2/authorize?' + params);
}

// Reconstruir el destino a partir del ID. No conservar códigos de servidor
// privado, parámetros de seguimiento ni el resto del enlace compartido.
export function robloxGameUrl(value) {
  if (typeof value !== 'string') return '';
  const url = value.trim();
  if (url.length > 1024 || /[\s\\\p{C}]/u.test(url)) return '';
  const match = /^https:\/\/(?:(?:www|m)\.)?roblox\.com\/(?:[a-z]{2}(?:-[a-z]{2,4})?\/)?games\/([1-9][0-9]{0,18})(?:\/[^/?#]*)?\/?(?:[?#].*)?$/i.exec(url);
  const id = match?.[1];
  if (!id || (id.length === 19 && id > '9223372036854775807')) return '';
  return 'https://www.roblox.com/games/' + id;
}

// Solo aceptamos rutas de medios emitidas para este juego por el servicio.
export function mediaUrl(value, slug) {
  const prefix = base + 'media/' + slug + '/';
  return typeof value === 'string' && /^[a-z0-9-]{1,64}$/.test(slug) && value.startsWith(prefix)
    && /^[a-f0-9]{64}\.(?:png|webp|mp4)$/.test(value.slice(prefix.length)) ? value : '';
}

export function uploadMedia(slug, kind, file, token) {
  if (!/^[a-z0-9-]{1,64}$/.test(slug) || !['icon','cover','video'].includes(kind))
    throw Object.assign(new Error('API'), { status: 403 });
  return subir(slug + '/' + kind, file, token);
}

// kind: icon, cover o post
export const uploadClub = (club, kind, file, token) => subir('clubs/' + club + '/' + kind, file, token);

async function subir(ruta, file, token) {
  if (!token) throw Object.assign(new Error('API'), { status: 403 });
  const response = await fetch(base + 'media/' + ruta, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': file.type },
    body: file, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    signal: AbortSignal.timeout(85000),
  });
  if (!response.ok) throw Object.assign(new Error('API'), { status: response.status });
  return response.json();
}
