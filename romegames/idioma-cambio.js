// Cambiar de idioma vuelve a cargar la pagina. Lo que se estaba escribiendo se guarda y vuelve a su campo
import { idioma } from './idioma.js?v=1';

const Clave = 'rg.escrito';
const campos = 'textarea, select, input:not([type=file], [type=hidden], [type=button], [type=submit]), [contenteditable=true]';
const editable = (el) => el.isContentEditable && !('value' in el);
const marca = (el) => el.type === 'checkbox' || el.type === 'radio';
const valor = (el) => (editable(el) ? el.innerText : marca(el) ? el.checked : el.value);
const inicial = (el) => {
  if (editable(el)) return '';
  if (marca(el)) return el.defaultChecked;
  if (el.tagName === 'SELECT') return (Array.from(el.options).find((o) => o.defaultSelected) || el.options[0])?.value;
  return el.defaultValue;
};
// El mismo campo tras recargar: su etiqueta, sus nombres y que puesto ocupa entre los iguales
function firmas() {
  const vistos = {};
  return Array.from(document.querySelectorAll(campos), (el) => {
    const datos = Array.from(el.attributes).filter((a) => /^(id|name|type|data-[\w-]+)$/.test(a.name)).map((a) => a.name + '=' + a.value);
    const firma = [el.tagName, ...datos.sort(), marca(el) ? el.value : ''].join('|');
    vistos[firma] = (vistos[firma] || 0) + 1;
    return [firma + '#' + vistos[firma], el];
  });
}
// Una contraseña no se guarda y un archivo elegido no se puede volver a poner
export const sePierde = () =>
  Array.from(document.querySelectorAll('input[type=password], input[type=file]')).some((el) => (el.type === 'file' ? el.files.length : el.value));

export function cambiarIdioma(nuevo, clave = 'rg.idioma') {
  if (nuevo === idioma) return;
  const url = new URL(location.href);
  try {
    localStorage.setItem(clave, nuevo);
  } catch {
    url.searchParams.set('lang', nuevo);
  }
  try {
    const escrito = firmas().filter(([, el]) => el.type !== 'password' && !el.hasAttribute('data-idioma') && valor(el) !== inicial(el)).map(([firma, el]) => [firma, valor(el)]);
    sessionStorage.setItem(Clave, JSON.stringify({ hash: location.hash, alto: scrollY, escrito }));
  } catch {}
  if (url.searchParams.has('lang')) {
    url.searchParams.set('lang', nuevo);
    history.replaceState(null, '', url);
  }
  location.reload();
}

// La cuenta lleva su idioma a otros aparatos. Lo elegido aqui, o en el enlace, va primero
export function idiomaDeLaCuenta(suyo, guardar) {
  if (suyo === undefined || new URLSearchParams(location.search).has('lang')) return;
  if (!suyo) return void guardar(idioma);
  try {
    if (!localStorage.getItem('rg.idioma')) cambiarIdioma(suyo, 'rg.idioma.cuenta');
  } catch {}
}

export function volverAEscribir() {
  let antes;
  try {
    antes = JSON.parse(sessionStorage.getItem(Clave));
    sessionStorage.removeItem(Clave);
  } catch {}
  if (!antes || antes.hash !== location.hash) return;
  const faltan = new Map(antes.escrito);
  let subir = antes.alto;
  const poner = () => {
    if (subir && document.documentElement.scrollHeight >= subir + innerHeight) {
      scrollTo(0, subir);
      subir = 0;
    }
    for (const [firma, el] of faltan.size ? firmas() : []) {
      if (!faltan.has(firma)) continue;
      const v = faltan.get(firma);
      faltan.delete(firma);
      if (valor(el) !== inicial(el)) continue;
      if (editable(el)) el.innerText = v;
      else if (marca(el)) el.checked = v;
      else el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      if (marca(el) || el.tagName === 'SELECT') el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (!faltan.size && !subir) mira.disconnect();
  };
  const mira = new MutationObserver(poner);
  mira.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => mira.disconnect(), 15000);
  poner();
}
