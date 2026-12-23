import { tr } from './idioma.js?v=1';
import { normalize } from './appearance.js?v=24';
import { request } from './api.js?v=14';

// Avatar e inventario comparten la cola incluso al volver a montar el editor.
// Una petición en curso y, como máximo, la última edición pendiente.
let active;
let revision = 0;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const owner = (p) => p?.id || p?.userId;
const key = (s) => 'rg.avatar.pending.' + s.id;
const current = (s) => active === s && s.get().token === s.token && owner(s.get().social.profile) === s.id;

function reset() {
  if (active) clearTimeout(active.timer);
  active = null;
}

// Una lectura de /state iniciada antes de la confirmación no debe deshacerla.
export function avatarState(token) {
  if (active && active.token !== token) reset();
  const before = revision;
  return (profile) => {
    const s = active;
    if (!s || s.token !== token || owner(profile) !== s.id) return;
    if (before !== revision && s.confirmed) profile.avatar = normalize(s.confirmed);
    else if (!s.draft && !s.writing) s.confirmed = normalize(profile.avatar);
  };
}

function remember(s) {
  // Sin token, solo en la pestaña y separado por cuenta. Un corte de red
  // durante la navegación no pierde la última edición.
  try {
    if (s.draft && !s.rejected)
      sessionStorage.setItem(key(s), JSON.stringify({ base: s.confirmed, sent: s.writing, draft: s.draft }));
    else sessionStorage.removeItem(key(s));
  } catch {}
}

function notify(s, text) {
  s.message = text;
  if (current(s)) s.report?.(text);
}

function schedule(s, delay) {
  clearTimeout(s.timer);
  s.timer = setTimeout(() => send(s), delay);
}

function send(s) {
  if (!current(s) || !s.draft || s.rejected) return;
  if (s.writing) return s.job;
  clearTimeout(s.timer);
  const data = s.writing = s.draft;
  remember(s);
  s.job = request('social', { op: 'avatar', avatar: data }, s.token)
    .then(() => {
      if (!current(s)) return;
      revision++;
      s.confirmed = data;
      s.failures = 0;
      const profile = s.get().social.profile;
      profile.avatar = normalize(data);
      if (same(s.draft, data)) {
        s.draft = null;
        notify(s, '');
      }
      s.refresh();
    }, (err) => {
      if (!current(s)) return;
      if (!same(s.draft, data)) return;
      const status = err.status;
      s.rejected = !!status && status < 500 && ![408, 429].includes(status);
      if (!s.rejected) {
        s.failures++;
        const wait = status === 429 ? 60000 : Math.min(30000, 1200 * 2 ** Math.min(s.failures - 1, 5));
        s.retryAt = Date.now() + wait;
        schedule(s, wait);
      }
      const message = status === 401 ? tr`La sesión caducó. Vuelve a iniciar sesión.`
        : s.rejected ? tr`No se guardó el Personaje. Revisa las prendas y vuelve a intentarlo.`
        : tr`Guardado pendiente. Se reintentará al recuperar la conexión.`;
      notify(s, message);
      if (!s.report && (s.rejected || s.failures === 1)) s.toast(message);
    })
    .finally(() => {
      s.writing = null;
      if (!current(s)) return;
      remember(s);
      if (s.draft && !same(s.draft, data)) return send(s);
    });
  return s.job;
}

export async function flushAvatar(token) {
  const s = active;
  if (!s || !s.draft || s.token !== token || !current(s)) return;
  remember(s);
  if (s.rejected || s.retryAt > Date.now()) return;
  let timer;
  try {
    await Promise.race([send(s), new Promise(resolve => { timer = setTimeout(resolve, 1200); })]);
  } finally {
    clearTimeout(timer);
  }
}

export function avatarEditor({get, report, toast, refresh}) {
  const {token, social: {profile}} = get();
  const id = owner(profile);
  if (!token || !id) return null;
  if (active && (active.token !== token || active.id !== id)) reset();
  const s = active ??= {
    token, id, get, toast, refresh, confirmed: normalize(profile.avatar),
    failures: 0, draft: null, writing: null, message: '',
  };
  s.report = report;
  if (!s.draft) {
    s.confirmed = normalize(profile.avatar);
    try {
      const pending = JSON.parse(sessionStorage.getItem(key(s)));
      // Si el servidor ya tiene otra edición, no sobreescribirla al volver.
      if (pending?.draft && !same(pending.draft, s.confirmed) &&
          (same(pending.base, s.confirmed) || same(pending.sent, s.confirmed))) {
        s.draft = normalize(pending.draft);
        schedule(s, 0);
      } else if (pending) sessionStorage.removeItem(key(s));
    } catch {}
  }
  return {
    get value() { return normalize(s.draft || s.confirmed); },
    get message() { return s.message; },
    edit(value) {
      if (!current(s) || s.report !== report) return;
      const data = normalize(value);
      if (same(s.draft || s.confirmed, data)) return;
      clearTimeout(s.timer);
      s.rejected = false;
      s.failures = 0;
      s.retryAt = 0;
      // Volver al original mientras ya se está enviando otra versión sí
      // requiere otra petición. Durante el debounce se puede cancelar.
      s.draft = !s.writing && same(data, s.confirmed) ? null : data;
      notify(s, s.draft ? tr`Guardando…` : '');
      remember(s);
      if (s.draft) schedule(s, 320);
    },
    detach() {
      if (s.report === report) s.report = null;
      if (current(s)) void flushAvatar(token);
    },
  };
}

function flush() {
  if (active) void flushAvatar(active.token);
}
window.addEventListener('pagehide', flush);
window.addEventListener('hashchange', flush);
window.addEventListener('online', () => {
  if (active && current(active) && !active.rejected) {
    active.retryAt = 0;
    flush();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) flush();
});
