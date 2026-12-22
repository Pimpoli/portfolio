// Idioma de la web. El texto en español es la clave y su version en ingles sale de los archivos en-*.js
// Asi se usa: tr`Guardar`, tr`Quedan ${n} Stars` y tr(nombre) para lo que llega de una lista
export const idioma = globalThis.document?.documentElement.lang === 'en' ? 'en' : 'es';
export const region = idioma === 'en' ? 'en-US' : 'es-MX';
const Ingles = Object.create(null);
const cortados = new WeakMap(); // Cada molde se parte una sola vez

export const usar = (...listas) => Object.assign(Ingles, ...listas);

function buscar(texto) {
  const [, antes, clave, despues] = /^(\s*)([^]*?)(\s*)$/.exec(texto);
  // Lo que va tras @@ separa dos usos de la misma palabra y no se ve
  const suyo = clave.split('@@')[0];
  if (idioma !== 'en') return { antes, suyo, despues };
  const corta = clave.replace(/\s+/g, ' ');
  return { antes, suyo: Ingles[corta] ?? Ingles[corta.split('@@')[0]] ?? suyo, despues };
}
function rellenar({ antes, suyo, despues }, datos) {
  // ['{0} vote', '{0} votes'] elige segun el primer dato, o el que diga el tercer valor
  if (Array.isArray(suyo)) suyo = suyo[String(datos[suyo[2] || 0]) === '1' ? 0 : 1];
  return antes + (datos.length ? suyo.replace(/\{(\d+)\}/g, (hueco, n) => (n in datos ? datos[n] : hueco)) : suyo) + despues;
}
export function tr(textos, ...datos) {
  if (typeof textos === 'string') return rellenar(buscar(textos), []);
  if (!Array.isArray(textos)) return textos;
  if (!cortados.has(textos)) cortados.set(textos, buscar(textos.reduce((s, x, i) => s + `{${i - 1}}` + x)));
  return rellenar(cortados.get(textos), datos);
}
// Lo que la API manda ya escrito en español: frases de en-api.js, con {0} en lugar de lo que cambia
const Frases = Object.create(null);
const Moldes = [];
export function usarApi(lista) {
  Object.assign(Frases, lista);
  for (const [clave, ingles] of Object.entries(lista))
    if (/\{\d\}/.test(clave)) Moldes.push([new RegExp('^' + clave.replace(/[.*+?^$|()[\]\\]/g, '\\$&').replace(/\{\d\}/g, '([^]*?)') + '$'), ingles]);
}
export function trApi(texto) {
  if (idioma !== 'en' || !texto) return texto;
  if (texto in Frases) return Frases[texto];
  for (const [molde, ingles] of Moldes) {
    const partes = molde.exec(texto);
    if (partes) return ingles.replace(/\{(\d)\}/g, (_, n) => trApi(partes[+n + 1])).trim();
  }
  return texto;
}
// Nombres de idioma, fechas y numeros van con la region: n.toLocaleString(region)
export const idiomas = { es: 'Español', en: 'English' };
