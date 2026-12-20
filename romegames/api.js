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
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    keepalive: path === 'play' && body?.op === 'pulse' && body.paused === true,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal,
  });
  if (!response.ok) {
    const error = Object.assign(new Error('API'), { status: response.status });
    if (response.status === 403 || response.status === 409) {
      const body = await response.json().catch(() => null);
      if (['reserved', 'invite', 'taken'].includes(body?.error)) error.code = body.error;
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

// Solo aceptamos rutas de medios emitidas para este juego por el servicio.
export function mediaUrl(value, slug) {
  const prefix = base + 'media/' + slug + '/';
  return typeof value === 'string' && /^[a-z0-9-]{1,64}$/.test(slug) && value.startsWith(prefix)
    && /^[a-f0-9]{64}\.(?:webp|mp4)$/.test(value.slice(prefix.length)) ? value : '';
}

export async function uploadMedia(slug, kind, file, token) {
  if (!token || !/^[a-z0-9-]{1,64}$/.test(slug) || !['icon','cover','video'].includes(kind))
    throw Object.assign(new Error('API'), { status: 403 });
  const response = await fetch(base + 'media/' + slug + '/' + kind, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': file.type },
    body: file, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
    signal: AbortSignal.timeout(85000),
  });
  if (!response.ok) throw Object.assign(new Error('API'), { status: response.status });
  return response.json();
}
