#!/usr/bin/env node
// scripts/fetch-roblox.mjs — Genera data/roblox.json con los datos públicos de Roblox que usa la web
// (juegos, portadas, iconos, vídeos, visitas, jugadores, me gusta, perfil, avatar y miembros del grupo).
//
// Lo ejecuta el GitHub Action de presencia llamando a las APIs de Roblox directamente, sin roproxy.
// Así la web carga los juegos desde su propio dominio aunque roproxy falle o limite peticiones.
// Si una parte falla, se conserva lo que ya había en data/roblox.json.
//
// Uso: node scripts/fetch-roblox.mjs   (Node 18+)

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { collectGames } from '../js/roblox-games.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data', 'roblox.json');

// ─── Configuración: se lee de js/config.js para no repetir los IDs ──────────
async function loadConfig() {
  const src = await readFile(path.join(ROOT, 'js', 'config.js'), 'utf8');
  const win = {};
  new Function('window', src)(win);
  return win.SITE;
}

async function readPrevious() {
  try { return JSON.parse(await readFile(OUT, 'utf8')); } catch { return {}; }
}

// ─── Red ─────────────────────────────────────────────────────────────────────
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function getJSON(url, { retries = 2, fetchImpl = globalThis.fetch } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetchImpl(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'pimpolidev-portfolio (GitHub Action)' },
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) return await res.json();
      if (res.status !== 429 && res.status < 500) {
        console.warn(`✗ ${res.status} ${url}`);
        return null;
      }
      console.warn(`… ${res.status} ${url} (reintento ${attempt + 1})`);
    } catch (e) {
      console.warn(`… ${e.message} ${url} (reintento ${attempt + 1})`);
    }
    if (attempt >= retries) return null;
    await sleep(1500 * 2 ** attempt);
  }
}

const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const https = (u) => (typeof u === 'string' && u.startsWith('https://') ? u : null);

// ─── Recogida de datos ───────────────────────────────────────────────────────
export async function collect(site, previous = {}, fetchImpl = globalThis.fetch) {
  const get = (url) => getJSON(url, { fetchImpl });
  const { games, fresh, groupFetched } = await collectGames(site, previous.games || [], get, { withVideos: true });
  if (!groupFetched) console.warn('::warning::Listado del grupo incompleto. Se conserva la lista anterior.');

  // Perfil, avatar y grupo
  const uidUser = site.robloxUserId;
  const [user, fol, fri, avatar, head, group] = await Promise.all([
    get(`https://users.roblox.com/v1/users/${uidUser}`),
    get(`https://friends.roblox.com/v1/users/${uidUser}/followers/count`),
    get(`https://friends.roblox.com/v1/users/${uidUser}/friends/count`),
    get(`https://thumbnails.roblox.com/v1/users/avatar?userIds=${uidUser}&size=720x720&format=Png&isCircular=false`),
    get(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${uidUser}&size=420x420&format=Png&isCircular=true`),
    get(`https://groups.roblox.com/v1/groups/${site.robloxGroupId}`),
  ]);
  const prevUser = previous.user || {};
  const imageOf = (d) => (d?.data?.[0]?.state === 'Completed' ? https(d.data[0].imageUrl) : null);

  return {
    updatedAt: new Date().toISOString(),
    user: {
      displayName: user?.displayName || user?.name || prevUser.displayName || '',
      created: user?.created || prevUser.created || null,
      followers: num(fol?.count) ?? num(prevUser.followers),
      friends: num(fri?.count) ?? num(prevUser.friends),
      avatar: imageOf(avatar) || https(prevUser.avatar),
      headshot: imageOf(head) || https(prevUser.headshot),
    },
    group: { members: num(group?.memberCount) ?? num(previous.group?.members) },
    games,
    _fresh: fresh || Boolean(user),
  };
}

// ─── Ejecución ───────────────────────────────────────────────────────────────
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const site = await loadConfig();
  const previous = await readPrevious();
  const data = await collect(site, previous);
  const fresh = data._fresh;
  delete data._fresh;
  if (!fresh) {
    console.error('::warning::No se pudo obtener ningún dato nuevo de Roblox; data/roblox.json no cambia.');
    process.exit(0);
  }
  await writeFile(OUT, JSON.stringify(data, null, 2) + '\n', 'utf8');
  const ok = data.games.filter((g) => g.icon || g.thumbnails.length).length;
  console.log(`✓ data/roblox.json: ${data.games.length} juegos (${ok} con imágenes), avatar ${data.user.avatar ? 'sí' : 'no'}`);
}
