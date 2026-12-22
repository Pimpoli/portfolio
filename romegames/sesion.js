// Dónde vive la sesión en este navegador. localStorage dura al cerrarlo y
// sessionStorage solo lo que dure la pestaña.
const KEY = 'rg.session';
const ACCOUNTS = 'rg.accounts';
const CHOICE = 'rg.remember';
const kept = new Set();

function read(store, key) {
  try {
    return window[store].getItem(key) || '';
  } catch {
    return '';
  }
}

function write(store, key, value) {
  try {
    if (value) window[store].setItem(key, value);
    else window[store].removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export const wantsRemember = () => read('localStorage', CHOICE) !== 'no';
export const chooseRemember = (yes) => write('localStorage', CHOICE, yes ? '' : 'no');
export const remembered = (token) => kept.has(token);

export function openSession() {
  const saved = read('localStorage', KEY);
  if (saved) kept.add(saved);
  return read('sessionStorage', KEY) || saved;
}

export function saveSession(token, remember = kept.has(token)) {
  if (remember && write('localStorage', KEY, token)) {
    kept.add(token);
    write('sessionStorage', KEY);
  } else write('sessionStorage', KEY, token);
}

export function dropSession(token) {
  kept.delete(token);
  for (const store of ['sessionStorage', 'localStorage']) if (read(store, KEY) === token) write(store, KEY);
}

// Cuentas del menú, solo las que se pidió recordar.
export function readAccounts() {
  try {
    const list = JSON.parse(read('localStorage', ACCOUNTS) || '[]').filter(
      (row) => Array.isArray(row) && typeof row[0] === 'string' && row[0] && row[1]?.userId,
    );
    for (const [token] of list) kept.add(token);
    return list;
  } catch {
    return [];
  }
}

export function saveAccounts(sessions) {
  const list = [...sessions].filter(([token]) => kept.has(token)).slice(-8);
  write('localStorage', ACCOUNTS, list.length ? JSON.stringify(list) : '');
}

// Otra pestaña ha cerrado esta sesión o ha abierto una nueva.
export function watchSession(get, { closed, opened }) {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY && event.key !== null) return;
    const token = get();
    const saved = read('localStorage', KEY);
    if (!token) {
      if (saved) opened();
    } else if (kept.has(token) && saved !== token && !readAccounts().some((row) => row[0] === token)) closed();
  });
}
