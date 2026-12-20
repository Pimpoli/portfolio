const base = 'https://140-82-29-142.sslip.io/romegames-api/';
export const application = '1233053218964111431';

export async function request(path, body, token) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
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
