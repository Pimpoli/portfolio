// El generador de GitHub y la web usan el mismo catálogo. get(url) devuelve JSON o null.
const validId = (id) => Number.isSafeInteger(id) && id > 0;
const num = (n) => Number.isFinite(n) ? n : null;
const https = (url) => typeof url === 'string' && url.startsWith('https://');
const rows = (result) => Array.isArray(result?.data) ? result.data : [];

// Una página fallida no debe hacer desaparecer el resto de los juegos.
async function publicGames(groupId, get) {
  const games = [];
  const seen = new Set();
  const params = new URLSearchParams({ accessFilter: 'Public', limit: '50', sortOrder: 'Desc' });
  for (;;) {
    const page = await get(`https://games.roblox.com/v2/groups/${groupId}/gamesV2?${params}`);
    if (!Array.isArray(page?.data)) return null;
    for (const entry of page.data) {
      if (!validId(entry?.id) || !validId(entry.rootPlace?.id)) return null;
      if (entry.creator && (entry.creator.type !== 'Group' || entry.creator.id !== groupId)) return null;
      games.push({
        groupId, placeId: entry.rootPlace.id, universeId: entry.id, name: entry.name,
        description: entry.description, visits: num(entry.placeVisits),
        created: entry.created, updated: entry.updated,
      });
    }
    const cursor = page.nextPageCursor;
    if (cursor == null || cursor === '') return games;
    if (typeof cursor !== 'string' || seen.has(cursor)) return null;
    seen.add(cursor);
    params.set('cursor', cursor);
  }
}

function uniqueGames(games) {
  const places = new Set(), universes = new Set();
  return games.filter(({ placeId, universeId }) => {
    if (!validId(placeId) || places.has(placeId) || universes.has(universeId)) return false;
    places.add(placeId);
    if (validId(universeId)) universes.add(universeId);
    return true;
  });
}

export async function collectGames(site, previous, get, { withVideos = false } = {}) {
  const groupId = site.robloxGroupId;
  const byPlace = new Map(previous.map(g => [g.placeId, g]));
  const byUniverse = new Map(previous.filter(g => g.universeId).map(g => [g.universeId, g]));
  const group = await publicGames(groupId, get);
  const listed = group ?? previous.filter(g => g.groupId === groupId);
  const extras = await Promise.all((site.extraGames || []).map(async game => {
    const known = byPlace.get(game.placeId);
    const uid = known?.universeId ?? (await get(`https://apis.roblox.com/universes/v1/places/${game.placeId}/universe`))?.universeId;
    return { ...game, name: known?.name || game.name, groupId: null, universeId: validId(uid) ? uid : null };
  }));
  // Un enlace a un lugar secundario de una experiencia no suma otras visitas.
  const catalog = uniqueGames([...listed, ...extras]);
  const ids = catalog.map(g => g.universeId).filter(validId);
  const info = new Map(), icons = new Map(), thumbs = new Map(), votes = new Map(), videos = new Map();

  for (let start = 0; start < ids.length; start += 20) {
    const batch = ids.slice(start, start + 20);
    const q = batch.join(',');
    const [details, images, covers, ratings] = await Promise.all([
      get(`https://games.roblox.com/v1/games?universeIds=${q}`),
      get(`https://thumbnails.roblox.com/v1/games/icons?universeIds=${q}&returnPolicy=PlaceHolder&size=150x150&format=Png&isCircular=false`),
      get(`https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${q}&countPerUniverse=10&defaults=true&size=768x432&format=Png&isCircular=false`),
      get(`https://games.roblox.com/v1/games/votes?universeIds=${q}`),
    ]);
    for (const game of rows(details)) info.set(game.id, game);
    for (const item of rows(images)) {
      if (item.state === 'Completed' && https(item.imageUrl)) icons.set(item.targetId, item.imageUrl);
    }
    for (const item of rows(covers)) {
      const urls = (item.thumbnails || []).filter(t => t.state === 'Completed' && https(t.imageUrl)).map(t => t.imageUrl);
      if (urls.length) thumbs.set(item.universeId, urls);
    }
    for (const vote of rows(ratings)) votes.set(vote.id, vote);
  }

  // Solo el generador consulta las galerías por adelantado.
  if (withVideos) {
    for (let i = 0; i < ids.length; i += 5) {
      await Promise.all(ids.slice(i, i + 5).map(async uid => {
        const media = await get(`https://games.roblox.com/v2/games/${uid}/media`);
        if (Array.isArray(media?.data)) {
          videos.set(uid, media.data
            .filter(m => m.assetType === 'YouTubeVideo' && /^[\w-]{11}$/.test(m.videoHash) && m.approved !== false)
            .map(m => ({ id: m.videoHash, title: String(m.videoTitle || '') })));
        }
      }));
    }
  }

  const games = catalog.map(game => {
    const { placeId, universeId, groupId } = game;
    const old = byUniverse.get(universeId) || byPlace.get(placeId) || {};
    const data = info.get(universeId);
    const vote = votes.get(universeId);
    const upVotes = num(vote?.upVotes) ?? num(old.upVotes);
    const downVotes = num(vote?.downVotes) ?? num(old.downVotes);
    const total = (upVotes ?? 0) + (downVotes ?? 0);
    return {
      placeId, universeId, groupId,
      name: data?.name || game.name || old.name,
      description: data?.description ?? game.description ?? old.description ?? '',
      creator: data?.creator?.name || old.creator || '',
      visits: num(data?.visits) ?? game.visits ?? num(old.visits),
      playing: num(data?.playing) ?? num(old.playing),
      favorites: num(data?.favoritedCount) ?? num(old.favorites),
      maxPlayers: num(data?.maxPlayers) ?? num(old.maxPlayers),
      genre: data ? (data.genre && data.genre !== 'All' ? data.genre : '') : (old.genre || ''),
      created: data?.created || game.created || old.created || null,
      updated: data?.updated || game.updated || old.updated || null,
      upVotes, downVotes,
      likes: total ? Math.round(upVotes / total * 100) : vote ? null : num(old.likes),
      icon: icons.get(universeId) || old.icon || null,
      thumbnails: thumbs.get(universeId) || old.thumbnails || [],
      videos: videos.get(universeId) || old.videos || null,
    };
  });
  return { games, fresh: group !== null || info.size > 0, groupFetched: group !== null };
}
