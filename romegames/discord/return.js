import { request } from '../api.js?v=2';

const result = new URLSearchParams(location.hash.slice(1));
history.replaceState(null, '', location.pathname);
let back = '';
try {
  const state = JSON.parse(sessionStorage.getItem('rg.oauth'));
  sessionStorage.removeItem('rg.oauth');
  if (!state || state.nonce !== result.get('state') || Date.now() - state.start > 600000) throw Error();
  if (/^#[a-z0-9/-]+$/.test(state.route)) back = state.route;
  const access = result.get('access_token');
  if (!access || result.get('token_type')?.toLowerCase() !== 'bearer') throw Error();
  const { token } = await request('login', { access });
  sessionStorage.setItem('rg.session', token);
  sessionStorage.setItem('rg.message', 'Sesión iniciada con Discord');
} catch {
  try {
    sessionStorage.setItem(
      'rg.message',
      'No se completó el acceso. Puedes volver a intentarlo o pedir un código.'
    );
  } catch {}
}
location.replace('../' + back);
