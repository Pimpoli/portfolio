import { uploadClub } from './api.js?v=12';
import { paraSubir } from './imagen.js?v=2';

export const symbols = ['game', 'bolt', 'trophy', 'group', 'build', 'heart', 'compass', 'star'];
export const symbolsEs = ['Mando', 'Rayo', 'Trofeo', 'Equipo', 'Cubo', 'Corazón', 'Brújula', 'Estrella'];
export const rankKeys = ['owner', 'mod', 'member'];
export const emojiList = [
  ['heart', '❤️', 'Me encanta'],
  ['laugh', '😂', 'Divertido'],
  ['like', '👍', 'Me gusta'],
  ['fire', '🔥', 'Genial'],
  ['wow', '😮', 'Sorpresa'],
  ['sad', '😢', 'Triste'],
  ['skull', '💀', 'Épico'],
  ['angry', '😡', 'Molesto'],
];
export const socialPlatforms = [
  ['x', 'X (Twitter)', 'https://x.com/'],
  ['youtube', 'YouTube', 'https://youtube.com/@'],
  ['discord', 'Discord', 'https://discord.gg/'],
  ['roblox', 'Roblox', 'https://www.roblox.com/'],
];
export const socialIcons = {
  x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M18.2 2.3h3.3l-7.2 8.3L22.8 22h-6.6l-5.2-6.8L5 22H1.7l7.7-8.8L1.3 2.3h6.8l4.7 6.2zm-1.2 17.7h1.8L7.1 4.2H5.2z"/></svg>',
  youtube: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M23 12s0-3.5-.5-5.2a3 3 0 0 0-2.1-2.1C18.6 4.2 12 4.2 12 4.2s-6.6 0-8.4.5a3 3 0 0 0-2.1 2.1C1 8.5 1 12 1 12s0 3.5.5 5.2a3 3 0 0 0 2.1 2.1c1.8.5 8.4.5 8.4.5s6.6 0 8.4-.5a3 3 0 0 0 2.1-2.1c.5-1.7.5-5.2.5-5.2ZM9.8 15.3V8.7l5.7 3.3Z"/></svg>',
  discord: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M19.3 5.3A16 16 0 0 0 15.3 4l-.5 1a14.8 14.8 0 0 0-5.6 0L8.7 4a16 16 0 0 0-4 1.3C2.2 9 1.5 12.7 1.8 16.3A16.3 16.3 0 0 0 6.8 19l1-1.7a10.5 10.5 0 0 1-1.6-.8l.4-.3a11.5 11.5 0 0 0 10.8 0l.4.3c-.5.3-1 .6-1.6.8l1 1.7a16.3 16.3 0 0 0 5-2.7c.4-4.2-.7-7.8-2.9-11ZM8.7 14.1c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2Z"/></svg>',
  roblox: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="m6.4 3.2 14.4 3.8-3.8 14.4-14.4-3.8Zm4.2 6.8-1 3.7 3.7 1 1-3.7Z"/></svg>',
};

export const logLabels = {
  newClub: 'Creó la comunidad',
  editClub: 'Editó la información',
  join: 'Se unió o solicitó acceso',
  leave: 'Salió o canceló una solicitud',
  post: 'Publicó en el foro',
  erasePost: 'Retiró una publicación',
  'seat:member': 'Aprobó un ingreso o cambió un rol',
  'seat:mod': 'Nombró a un moderador',
  'seat:remove': 'Retiró a un participante',
  'seat:banned': 'Bloquear participante',
  'clubPublisher:grant': 'Autorizó la publicación de experiencias',
  'clubPublisher:revoke': 'Retiró el permiso de publicar experiencias',
  clubImage: 'Actualizó una imagen',
  clubRank: 'Guardó un rol',
  removeClubRank: 'Eliminó un rol',
  assignRank: 'Asignó un rol',
  clubEvent: 'Creó un evento',
  cancelClubEvent: 'Canceló un evento',
  highlightPost: 'Actualizó los anuncios',
  clubPolicy: 'Modificó la configuración de la comunidad',
  clubLinks: 'Actualizó los enlaces sociales',
  clubCategory: 'Modificó las categorías del foro',
  'clubOwner:offer': 'Propuso un cambio de propietario',
  'clubOwner:cancel': 'Canceló el cambio de propietario',
  'clubOwner:accept': 'Aceptó la propiedad',
  'alliance:ask': 'Envió una solicitud de afiliación',
  'alliance:accept': 'Aceptó una afiliación',
  'alliance:remove': 'Retiró una afiliación o solicitud',
};

export const adminPages = [
  'configurar',
  'acceso',
  'gestionar',
  'ingresos',
  'ventas',
  'fondos',
  'solicitudes',
  'bloqueados',
  'roles',
  'moderacion',
  'alianzas',
  'registro',
  'datos',
  'foros',
  'propiedad',
  'enlaces',
  'nivel',
  'pausa',
];

export const revenuePages = ['ingresos', 'ventas', 'fondos'];
export const plain = (value) => String(value || '').trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/^@/, '');
export const active = (condition) => (condition ? 'aria-current="page"' : '');
export const count = (c, cap = false) => `${Number(c.members || 0).toLocaleString('es-MX')} ${c.members === 1 ? (cap ? 'Miembro' : 'miembro') : cap ? 'Miembros' : 'miembros'}`;
// Las de antes vienen dentro, en base64. Las nuevas son una direccion
export const imageUrl = (data) => (/^https:/.test(data) ? data : `data:image/webp;base64,${data}`);

export function detectPlatform(url) {
  const s = String(url || '').toLowerCase();
  if (s.includes('youtube.com/') || s.includes('youtu.be/')) return 'youtube';
  if (s.includes('discord.gg/') || s.includes('discord.com/')) return 'discord';
  if (s.includes('roblox.com/')) return 'roblox';
  return 'x';
}

export function validSocialUrl(url) {
  return /^https:\/\/(?:(?:www\.)?(?:youtube\.com\/(?:@|channel\/)|x\.com\/)|discord\.gg\/)[a-zA-Z0-9_-]{2,70}$/.test(url) ||
    /^https:\/\/(?:www\.)?roblox\.com\/(?:[a-z]{2}\/)?(?:communities|groups|games|users)\/[a-zA-Z0-9_/-]{1,90}$/.test(url);
}

// Para los iPhone viejos, que no pueden prepararla en un Worker
async function conCanvas(file, kind) {
  const foto = await createImageBitmap(file);
  const { width: w, height: h } = foto;
  const tope = { icon: [1024, 1024], cover: [1920, 608] }[kind];
  const forma = tope ? tope[0] / tope[1] : w / h;
  const cw = Math.min(w, h * forma), ch = Math.min(h, w / forma);
  const k = tope ? Math.min(1, tope[0] / cw) : Math.min(1, 1920 / Math.max(w, h), Math.sqrt(2.5e6 / (w * h)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(cw * k + 0.01));
  canvas.height = Math.max(1, Math.floor(ch * k + 0.01));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(foto, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, canvas.width, canvas.height);
  foto.close();
  return { archivo: await new Promise((listo) => canvas.toBlob(listo, 'image/png')) };
}

// Lista para subir y sin perder calidad. Las copias para cada pantalla las hace el servidor
export async function prepararFoto(file, kind) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file?.type)) throw Error('Elige una imagen JPG, PNG o WebP.');
  const preparada = self.OffscreenCanvas ? paraSubir(file, kind === 'cover' ? 'wall' : kind) : conCanvas(file, kind);
  const { archivo } = await preparada.catch(() => ({}));
  if (!archivo) throw Error('No pudimos abrir la imagen. Prueba con otra.');
  if (archivo.size > 8 * 1024 * 1024) throw Error('La imagen pesa más de 8 MB. Prueba con otra más ligera.');
  return archivo;
}

const fallosFoto = {
  413: 'La imagen pesa demasiado. Prueba con otra más ligera.',
  415: 'Elige una imagen JPG, PNG o WebP.',
  422: 'No se pudo usar esa imagen. Prueba con otra, o recórtala antes: cuadrada para el emblema y de 1920×608 para la portada.',
  429: 'Espera un momento antes de subir otra imagen.',
  507: 'No queda espacio para más imágenes en esta comunidad. Borra alguna y vuelve a intentarlo.',
};

// Si no entra lo decimos aqui. El resto de fallos los dice quien la llama
export async function subirFoto(club, kind, archivo, token, toast) {
  try {
    return await uploadClub(club, kind, archivo, token);
  } catch (err) {
    if (!fallosFoto[err.status]) throw err;
    toast(fallosFoto[err.status]);
  }
}

// La foto elegida, para enseñarla antes de subirla
const vistas = {};
export function vista(kind, archivo) {
  URL.revokeObjectURL(vistas[kind]);
  return (vistas[kind] = URL.createObjectURL(archivo));
}

export function localPolicy(clubId) {
  try {
    return JSON.parse(localStorage.getItem('rg.clubPrefs.' + clubId) || '{}') || {};
  } catch {
    return {};
  }
}

export function saveLocalPolicy(clubId, patch) {
  try {
    const next = { ...localPolicy(clubId), ...patch };
    localStorage.setItem('rg.clubPrefs.' + clubId, JSON.stringify(next));
    return next;
  } catch {
    return patch;
  }
}
