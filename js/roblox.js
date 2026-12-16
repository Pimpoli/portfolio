// js/roblox.js — Datos públicos de Roblox compartidos por stats, juegos y presencia.
//
// Dos fuentes, en este orden:
//   1. data/roblox.json: copia que genera el GitHub Action (scripts/fetch-roblox.mjs) llamando a
//      Roblox directamente. Está en el propio sitio, así que carga rápido y no falla aunque
//      roproxy esté caído o limitando peticiones.
//   2. roproxy.com en vivo: para tener números al día (jugadores conectados, etc.). Si falla,
//      se queda lo de la copia.
// Todas las llamadas en vivo usan la caché de sessionStorage, reintentan ante errores de red
// y respetan el rate-limit compartido. Los juegos se piden en lote.

(function () {
  'use strict';

  const { cache, fetchJSON, isRateLimited, asset } = window.U;
  const TTL = 10 * 60_000;
  const num = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : null);
  const YT = /^[\w-]{11}$/;
  const httpsUrl = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : null);

  async function cachedJSON(key, url, opts = {}, ttl = TTL) {
    const hit = cache.get(key, ttl);
    if (hit !== null) return hit;
    if (isRateLimited()) return null;
    const data = await fetchJSON(url, opts, 8000, 2);
    if (data !== null) cache.set(key, data);
    return data;
  }

  // ─── Copia local (data/roblox.json) ───────────────────────────────────────
  let snapshotPromise = null;
  function snapshot() {
    if (!snapshotPromise) {
      // Se pide una versión nueva cada 10 min para no quedarse con una copia vieja en caché
      snapshotPromise = fetchJSON(asset('data/roblox.json') + '?t=' + Math.floor(Date.now() / 600_000), {}, 5000, 1)
        .then((d) => (d && typeof d === 'object' ? d : null));
    }
    return snapshotPromise;
  }

  // ─── Juegos ────────────────────────────────────────────────────────────────
  // Las tarjetas y los contadores de una página comparten el mismo catálogo.
  const groupOnly = Boolean(document.querySelector('#games-container[data-group-only]'));
  const site = groupOnly ? { ...window.SITE, extraGames: [] } : window.SITE;

  function normalizeGame(s) {
    return {
      placeId: s.placeId, universeId: num(s.universeId), groupId: num(s.groupId),
      name: String(s.name || ''), description: String(s.description || ''), creator: String(s.creator || ''),
      visits: num(s.visits), playing: num(s.playing), favorites: num(s.favorites),
      upVotes: num(s.upVotes), downVotes: num(s.downVotes), likes: num(s.likes),
      maxPlayers: num(s.maxPlayers), genre: typeof s.genre === 'string' ? s.genre : '',
      created: typeof s.created === 'string' ? s.created : null,
      updated: typeof s.updated === 'string' ? s.updated : null,
      icon: httpsUrl(s.icon),
      thumbnails: Array.isArray(s.thumbnails) ? s.thumbnails.map(httpsUrl).filter(Boolean) : [],
      videos: Array.isArray(s.videos)
        ? s.videos.filter(v => v && YT.test(v.id || '')).map(v => ({ id: v.id, title: String(v.title || '') }))
        : null,
    };
  }

  let gamesPromise;
  function getGames() {
    if (!gamesPromise) {
      gamesPromise = snapshot().then(snap => {
        const list = Array.isArray(snap?.games) ? snap.games : [];
        return list.filter(g => g?.placeId && (!groupOnly || g.groupId === site.robloxGroupId)).map(normalizeGame);
      });
    }
    return gamesPromise;
  }

  async function refreshGames(current) {
    try {
      const { collectGames } = await import('./roblox-games.mjs');
      const get = url => cachedJSON('rbx_games_' + url, url.replace('.roblox.com/', '.roproxy.com/'));
      const { games, fresh } = await collectGames(site, current, get);
      if (!fresh) return null;
      const list = games.map(normalizeGame);
      gamesPromise = Promise.resolve(list);
      return list;
    } catch (err) {
      console.warn('Roblox: using the saved games list.', err);
      return null;
    }
  }

  // Vídeos de YouTube de la galería del juego en Roblox (de la copia, o en vivo al abrir el juego)
  async function gameVideos(game) {
    if (Array.isArray(game?.videos)) return game.videos;
    if (!game?.universeId) return [];
    const d = await cachedJSON(`rbx_media_${game.universeId}`, `https://games.roproxy.com/v2/games/${game.universeId}/media`);
    return (d?.data || [])
      .filter((m) => m.assetType === 'YouTubeVideo' && YT.test(m.videoHash || '') && m.approved !== false)
      .map((m) => ({ id: m.videoHash, title: m.videoTitle || '' }));
  }

  // ─── Perfil, grupo y avatar: en vivo y, si falla, la copia ────────────────
  async function liveOr(liveFn, pick) {
    const live = await liveFn();
    if (live !== null && live !== undefined) return live;
    const snap = await snapshot();
    const v = snap ? pick(snap) : null;
    return v === undefined ? null : v;
  }

  function groupMembers() {
    return liveOr(async () => {
      const d = await cachedJSON(`rbx_group_${window.SITE.robloxGroupId}`, `https://groups.roproxy.com/v1/groups/${window.SITE.robloxGroupId}`);
      return num(d?.memberCount);
    }, (s) => num(s.group?.members));
  }

  function followers(userId) {
    return liveOr(async () => {
      const d = await cachedJSON(`rbx_fol_${userId}`, `https://friends.roproxy.com/v1/users/${userId}/followers/count`);
      return num(d?.count);
    }, (s) => num(s.user?.followers));
  }

  function friends(userId) {
    return liveOr(async () => {
      const d = await cachedJSON(`rbx_fri_${userId}`, `https://friends.roproxy.com/v1/users/${userId}/friends/count`);
      return num(d?.count);
    }, (s) => num(s.user?.friends));
  }

  // Perfil público: nombre visible y fecha de creación de la cuenta
  function profile(userId) {
    return liveOr(async () => {
      const d = await cachedJSON(`rbx_user_${userId}`, `https://users.roproxy.com/v1/users/${userId}`, {}, 24 * 60 * 60_000);
      return d ? { displayName: d.displayName || d.name || '', created: d.created || null } : null;
    }, (s) => (s.user ? { displayName: String(s.user.displayName || ''), created: s.user.created || null } : null));
  }

  // kind: 'full' = avatar de cuerpo entero (PNG transparente) · 'head' = retrato circular.
  // Primero la copia (ya es una URL de la CDN de Roblox) y, si no hay, en vivo.
  async function avatarUrl(userId, kind = 'head') {
    const snap = await snapshot();
    const fromSnap = httpsUrl(kind === 'full' ? snap?.user?.avatar : snap?.user?.headshot);
    if (fromSnap) return fromSnap;
    const url = kind === 'full'
      ? `https://thumbnails.roproxy.com/v1/users/avatar?userIds=${userId}&size=720x720&format=Png&isCircular=false`
      : `https://thumbnails.roproxy.com/v1/users/avatar-headshot?userIds=${userId}&size=420x420&format=Png&isCircular=true`;
    const d = await cachedJSON(`rbx_avt_${kind}_${userId}`, url);
    return httpsUrl(d?.data?.[0]?.imageUrl);
  }

  async function placeIcon(placeId) {
    if (!placeId) return null;
    // Si es uno de mis juegos, el icono ya está en la copia
    const games = await getGames();
    const mine = games.find((g) => g.placeId === placeId && g.icon);
    if (mine) return mine.icon;
    const d = await cachedJSON(`rbx_picon_${placeId}`, `https://thumbnails.roproxy.com/v1/places/gameicons?placeIds=${placeId}&returnPolicy=PlaceHolder&size=150x150&format=Png&isCircular=false`);
    return httpsUrl(d?.data?.[0]?.imageUrl);
  }

  // ─── Presencia ─────────────────────────────────────────────────────────────
  // Devuelve { type, game, placeId } con type 0 = desconectado, 1 = en línea, 2 = jugando, 3 = en Studio.
  // Solo se muestra el juego cuando está jugando; nunca el servidor (gameId) ni el lugar abierto en Studio.
  function normalize(p) {
    const type = typeof p?.userPresenceType === 'number' ? p.userPresenceType : 0;
    const playing = type === 2;
    return {
      type,
      game: playing && typeof p.lastLocation === 'string' && p.lastLocation.trim() ? p.lastLocation.trim() : null,
      placeId: playing ? (Number(p.rootPlaceId || p.placeId) || null) : null,
    };
  }

  async function presence(userId) {
    const KEY = `rbx_presence_${userId}`;
    const hit = cache.get(KEY, 45_000);
    if (hit !== null) return hit;
    const save = (v) => { cache.set(KEY, v); return v; };

    // 1. data/presence.json generado por el GitHub Action (válido durante 60 min)
    const j = await fetchJSON(asset('data/presence.json') + '?t=' + Math.floor(Date.now() / 60_000), {}, 4000);
    if (typeof j?.userPresenceType === 'number' && Date.now() - new Date(j.updatedAt || 0).getTime() < 60 * 60_000) {
      return save(normalize(j));
    }
    if (isRateLimited()) return null;

    const post = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userIds: [userId] }) };

    // 2. API pública de presencia (perfil con estado visible para todos): un tipo > 0 es fiable
    const p = await fetchJSON('https://presence.roproxy.com/v1/presence/users', post);
    const first = p?.userPresences?.[0];
    if (typeof first?.userPresenceType === 'number' && first.userPresenceType > 0) return save(normalize(first));

    // 3. Última conexión: si fue hace menos de 5 min, se considera en línea
    const lo = await fetchJSON('https://presence.roproxy.com/v1/presence/last-online', post);
    const ts = lo?.lastOnlineTimestamps?.[0]?.lastOnline;
    if (ts) return save({ type: Date.now() - new Date(ts).getTime() < 5 * 60_000 ? 1 : 0, game: null, placeId: null });

    if (first) return save(normalize(first));
    return null;
  }

  // When data/roblox.json was generated (for the "data as of" note)
  async function updatedAt() {
    const snap = await snapshot();
    return typeof snap?.updatedAt === 'string' ? snap.updatedAt : null;
  }

  window.Roblox = {
    getGames, refreshGames, gameVideos, groupMembers, followers, friends, profile, avatarUrl, placeIcon, presence, updatedAt,
  };
})();
