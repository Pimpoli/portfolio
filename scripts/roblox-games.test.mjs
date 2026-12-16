import assert from 'node:assert/strict';
import test from 'node:test';
import { collectGames } from '../js/roblox-games.mjs';

const site = { robloxGroupId: 42 };
const entry = id => ({
  id, name: `Game ${id}`, rootPlace: { id: id + 1000 }, placeVisits: id * 10,
  creator: { type: 'Group', id: 42 },
});

test('recorre los cursores públicos y cuenta cada universo una vez, incluso con lugares secundarios', async () => {
  const pages = [];
  const extraGames = [{ placeId: 3001 }, { placeId: 3002 }];
  const { games } = await collectGames({ ...site, extraGames }, [], async url => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === '/v2/groups/42/gamesV2') {
      assert.equal(searchParams.get('accessFilter'), 'Public');
      pages.push(searchParams.get('cursor'));
      return pages.length === 1
        ? { data: [entry(3), entry(2)], nextPageCursor: 'a+b/c=' }
        : { data: [entry(2), entry(1)], nextPageCursor: null };
    }
    if (pathname.includes('/places/3001/')) return { universeId: 3 };
    if (pathname.includes('/places/3002/')) return { universeId: 9 };
    if (pathname === '/v1/games') {
      assert.equal(searchParams.get('universeIds'), '3,2,1,9');
      return { data: [{ id: 9, name: 'Collab', visits: 40 }, { id: 2, visits: 22 }] };
    }
    return null;
  });
  assert.deepEqual(pages, [null, 'a+b/c=']);
  assert.deepEqual(games.map(g => g.placeId), [1003, 1002, 1001, 3002]);
  assert.deepEqual(games.filter(g => g.groupId === 42).map(g => g.universeId), [3, 2, 1]);
  assert.equal(games.reduce((n, g) => n + g.visits, 0), 102);
});

test('una página incompleta o un cursor repetido conserva la última lista del grupo', async () => {
  const old = [{ groupId: 42, universeId: 1, placeId: 1001, visits: 10, favorites: 3, name: 'Old' }];
  for (const repeat of [false, true]) {
    let calls = 0;
    const { games, groupFetched } = await collectGames(site, old, async url => {
      if (url.includes('gamesV2')) {
        assert.ok(++calls <= 2);
        return repeat || calls === 1 ? { data: [entry(2)], nextPageCursor: 'abc' } : null;
      }
      if (url.includes('/v1/games?')) return { data: [{ id: 1, visits: 11 }] };
      return null;
    });
    assert.equal(groupFetched, false);
    assert.deepEqual(games.map(g => [g.placeId, g.visits, g.favorites]), [[1001, 11, 3]]);
  }
});

test('actualiza altas y bajas, conserva datos que faltan y admite ceros reales', async () => {
  const old = [
    { groupId: 42, placeId: 1001, universeId: 1, playing: 4, favorites: 8, thumbnails: ['https://example.com/1'] },
    { groupId: 42, placeId: 1002, universeId: 2, visits: 100 },
  ];
  const { games } = await collectGames(site, old, async url => {
    if (url.includes('gamesV2')) return { data: [entry(3), entry(1)] };
    if (url.includes('/v1/games?')) return { data: [{ id: 1, visits: 0, playing: 0 }] };
    if (url.includes('/games/votes?')) return { data: [{ id: 3, upVotes: 5, downVotes: 2 }] };
    return null;
  });
  assert.deepEqual(games.map(g => g.universeId), [3, 1]);
  assert.equal(games[0].likes, 71);
  assert.equal(games[0].upVotes, 5);
  assert.equal(games[1].playing, 0);
  assert.equal(games[1].visits, 0);
  assert.equal(games[1].favorites, 8);
  assert.deepEqual(games[1].thumbnails, old[0].thumbnails);
  const empty = await collectGames(site, old, async () => ({ data: [] }));
  assert.equal(empty.fresh, true);
  assert.deepEqual(empty.games, []);
});

test('divide los metadatos en lotes y los empareja por ID, independientemente del orden', async () => {
  const sizes = [];
  const { games } = await collectGames(site, [], async url => {
    if (url.includes('gamesV2')) return { data: Array.from({ length: 47 }, (_, i) => entry(i + 1)) };
    if (!url.includes('/v1/games?')) return null;
    const ids = new URL(url).searchParams.get('universeIds').split(',').map(Number);
    sizes.push(ids.length);
    return { data: ids.reverse().map(id => ({ id, visits: id * 3 })) };
  });
  assert.deepEqual(sizes, [20, 20, 7]);
  assert.equal(games.length, 47);
  assert.ok(games.every(game => game.visits === game.universeId * 3));
});
