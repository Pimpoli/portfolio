// Paisajes originales de ROME. Comparten las capas de cielo, relieve y agua.
const skies = {
  rome: ['#110e42', '#492da5', '#a476ff', '#ffc2eb', '#7661ca', '#432687', '#271857', '#110e32'],
  marea: ['#092a67', '#0a75ae', '#4fd6e3', '#ffedbd', '#24a4bf', '#0a7a9d', '#16467a', '#082649'],
  noche: ['#050d24', '#112952', '#2869a1', '#95d4f7', '#264c82', '#173361', '#0e2144', '#060e23'],
  ambar: ['#541747', '#dd414a', '#ff9654', '#ffe39d', '#d86859', '#9e3d53', '#5a204a', '#291737'],
  bosque: ['#0a3841', '#176861', '#72bd87', '#fff1b1', '#52a680', '#22766a', '#104e4c', '#042b33'],
  galaxia: ['#1e0c45', '#781899', '#f746b7', '#ffafd7', '#9928a9', '#651285', '#37145f', '#1a0a33'],
};
const cache = new Map();
export function landscape(id) {
  if (cache.has(id)) return cache.get(id);
  const [dark, sky, light, sun, far, mid, near, base] = skies[id];
  const orbit = id === 'rome',
    galaxy = id === 'galaxia',
    moon = id === 'noche',
    ocean = id === 'marea',
    forest = id === 'bosque';
  let seed = id.charCodeAt(0);
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const n = (max) => Math.floor(rand() * max);
  const many = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
  const stops = (...cs) =>
    cs.map((c, i) => `<stop offset="${i / (cs.length - 1)}" stop-color="${c}"/>`).join('');
  const path = (d, c, alpha = 1) => `<path d="${d}" fill="${c}" opacity="${alpha}"/>`;
  const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const defs = `<defs>
 <linearGradient id="s" x2="0" y2="1">${stops(dark, sky, light, sun)}</linearGradient>
 <linearGradient id="sea" x2="0.15" y2="1">${stops(light, mid, near, base)}</linearGradient>
 <linearGradient id="ring">${stops(light, '#ffe7ff', sun, '#fff', light)}</linearGradient>
 <radialGradient id="halo"><stop stop-color="${sun}"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
 <radialGradient id="p" cx=".34" cy=".7" r=".73" fx=".22" fy=".67">${stops(near, sky, light, sun, '#fff')}</radialGradient>
 <clipPath id="disk"><circle r="112"/></clipPath>
 <path id="fir" d="M0 0l6 26-3-1 8 22-6-2 9 21-6-2 11 26-17-3v13h-4V86l-18 6 11-27-7 3 11-24-7 2 9-22-3 2Z"/>
 <path id="star" d="M0-8 1-1 7 0 1 1 0 8-1 1-7 0-1-1Z" fill="#fff"/>
 </defs>`;
  const celestial = orbit || galaxy || moon;
  const stars = celestial
    ? `<g fill="#fff">${many(185, () => `<circle cx="${n(800)}" cy="${n(245)}" r=".${4 + n(6)}" opacity=".${3 + n(7)}"/>`)}
 ${many(15, () => `<use href="#star" transform="translate(${n(800)} ${n(205)}) scale(.${3 + n(7)})"/>`)}
 ${many(4, (i) => `<path d="M${n(200) + i * 174} ${60 + n(132)}l${72 + n(45)} -39" stroke="url(#ring)" opacity=".6"/>`)}</g>`
    : '';
  const space = `<g transform="translate(${galaxy ? 532 : 457} 165) rotate(${galaxy ? -32 : -19})">
 ${circle(0, 0, 225, 'url(#halo)')}
 ${orbit ? '<ellipse rx="228" ry="36" stroke="url(#ring)" stroke-width="10" fill="none" opacity=".85"/>' : ''}
 ${circle(0, 0, 112, 'url(#p)')}
 <g clip-path="url(#disk)" opacity=".12">${many(13, () => `<path d="M-130 ${n(185) - 90}q110 44 270-3" stroke="${rand() < 0.5 ? sun : mid}" stroke-width="${n(10) + 1}" fill="none"/>`)}</g>
 ${orbit ? `<g fill="none" stroke="url(#ring)"><path d="M-228 0a228 36 0 0 0 456 0" stroke-width="11"/><path d="M-243 0a243 45 0 0 0 486 0M-210 0a210 29 0 0 0 420 0" stroke-width="2"/></g>` : ''}</g>
 ${circle(182, 120, galaxy ? 43 : 17, 'url(#p)')}${circle(681, 71, 10, 'url(#p)')}`;
  const solar = `${circle(468, 183, 222, 'url(#halo)')}${moon ? path('M505 60a66 66 0 1 0 53 100A75 75 0 0 1 505 60', '#edfaff') : circle(467, 204, forest ? 50 : 75, '#fff6cd')}
 ${many(14, () => path(`M${n(720)} ${145 + n(120)}l115 -3 -36 -3 76 1 -14 3 62 2Z`, sun, 0.35))}
 ${!moon ? many(8, () => path(`M${160 + n(205)} ${89 + n(92)}q7 -1 9 3q3 -7 12 -7q-8 2-11 10Z`, near)) : ''}`;
  function ridge(y, color, j, trees) {
    let d = '',
      pines = '';
    for (let x = -30; x <= 845; x += 10) {
      const top = Math.round(
        y +
          Math.sin(x * 0.025 + j) * 12 +
          Math.sin(x * 0.068 + j) * 4 +
          Math.cos(x * 0.011 + 2 * j) * 15 +
          n(8) -
          Math.pow(Math.abs(x - 410) / 410, 2) * (ocean ? 64 : 104),
      );
      d += `${x} ${top} `;
      if (trees) {
        const h = (n(22) + 5) * (j + 1);
        pines += `<use href="#fir" transform="translate(${x} ${top - h * 0.8}) scale(${h / 100})"/>`;
      }
    }
    return `<g fill="${color}"><path d="M${d}V460H-40Z"/>${pines}</g>`;
  }
  const peaks = `${path('M0 346V212L47 184 82 222 146 151 196 203 210 199 286 277 336 245 405 293 524 231 560 253 645 182 666 205 752 128 800 188V346Z', far)}
 ${path('M146 151 82 222 127 201 140 188 133 209 190 251 162 195 181 198ZM752 128 666 205 728 179 711 211 765 174 794 182ZM645 182 581 235 625 215Z', sun, 0.52)}`;
  const water = `<path fill="url(#sea)" d="M0 293H800V450H0Z"/>
 ${many(64, () => path(`M${n(820) - 20} ${296 + n(122)}l${10 + n(125)} -2 9 2Z`, sun, 0.22))}
 ${many(30, (i) => path(`M${406 + n(78) - i} ${297 + i * 4}h${n(64) + i}l-29 3Z`, sun, 0.74))}
 ${ocean ? path('M526 302h66l-10 9h-47ZM558 231v64h-34ZM563 254v40h27Z', near) : ''}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">${defs}<path fill="url(#s)" d="M0 0H800V315H0Z"/>${stars}${orbit || galaxy ? space : solar}
 ${ocean || forest ? ridge(306, far, 0, forest) : peaks}${ridge(320, mid, 1, forest || moon)}${water}${ridge(ocean ? 506 : 418, near, 2, !ocean && !galaxy)}${ridge(500, base, 3, !ocean && !galaxy)}</svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  cache.set(id, url);
  return url;
}
