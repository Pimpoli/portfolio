import { request } from './api.js?v=12';

// Solo lecturas. Nunca reenviar una acción de amistad, compra o edición.
export async function readAccount(op, token, current) {
  if (!['state', 'contacts', 'profileContacts'].includes(op)) throw new TypeError('Lectura desconocida');
  const waits = [400, 1300];
  for (let i = 0; ; i++) {
    if (!current()) throw new DOMException('Vista anterior', 'AbortError');
    try {
      const result = op === 'state'
        ? await request('state', null, token)
        : await request('social', { op }, token);
      if (op !== 'state' && !Array.isArray(result?.friends)) throw new SyntaxError('Lista incompleta');
      if (op === 'state' && token && !result?.name) throw new SyntaxError('Estado incompleto');
      return result;
    } catch (err) {
      const retry = [408, 500, 502, 503, 504].includes(err.status) ||
        ['TimeoutError', 'TypeError', 'SyntaxError'].includes(err.name);
      if (!retry || !current() || i === waits.length || navigator.onLine === false) throw err;
      await new Promise(resolve => setTimeout(resolve, waits[i]));
    }
  }
}
