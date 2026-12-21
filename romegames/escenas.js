export const sceneLabels = {
  rome: 'Órbita',
  marea: 'Marea',
  noche: 'Noche',
  ambar: 'Atardecer',
  bosque: 'Bosque',
  galaxia: 'Galaxia',
  neon: 'Ciudad neón',
  dunas: 'Dunas',
  coral: 'Arrecife',
  cerezos: 'Cerezos',
  polar: 'Luz polar',
  pradera: 'Pradera',
  volcan: 'Caldera',
  puerto: 'El faro',
};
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
  if (typeof id !== 'string' || !Object.hasOwn(sceneLabels, id)) id = 'rome';
  if (cache.has(id)) return cache.get(id);
  if (!Object.hasOwn(skies, id)) {
    const value = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(panorama(id));
    cache.set(id, value);
    return value;
  }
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

// Cada ilustración se genera una sola vez. Solo se elige un identificador local.
function panorama(id) {
  let seed = id.length + id.charCodeAt(0);
  const n = (max) => Math.floor(((seed = (seed * 16807) % 2147483647) * max) / 2147483647);
  const repeat = (amount, draw) => Array.from({ length: amount }, (_, i) => draw(i)).join('');
  const gradient = (name, colors, reverse = false) =>
    `<linearGradient id="${name}" x2="0" y1="${+reverse}" y2="${+!reverse}">${colors
      .map((color, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${color}"/>`)
      .join('')}</linearGradient>`;
  const dot = (x, y, r, c, opacity = 1) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${opacity}"/>`;
  const shape = (c, d, opacity = 1) => `<path d="${d}" fill="${c}" opacity="${opacity}"/>`;
  const line = (c, d, w = 1, opacity = 1) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" opacity="${opacity}"/>`;
  const place = (x, y, content, scale = 1, angle = 0) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${content}</g>`;
  const twinkle = (color, h = 215) =>
    shape(
      color,
      repeat(82, () => `M${n(800)} ${n(h)}h1v1h-1z`),
      0.8,
    ) +
    shape(
      color,
      repeat(12, () => `M${n(800)} ${n(h)}l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z`),
      0.75,
    );
  const reflection = (color, y) =>
    shape(
      color,
      repeat(54, () => `M${n(800)} ${y + n(450 - y)}l${n(64) + 5} -2 -3 3Z`),
      0.35,
    );
  const cloud = shape('#fff', 'M0 0q15-16 36-12q22-42 56-15q25-6 33 17q32-2 45 10Z', 0.68);
  const birds = shape('#26314c', 'M0 0q8-1 12 4Q15-3 27-5Q18-2 13 9Q9 3 0 0M34 20q5-2 10 2q4-6 9-7q-5 3-8 11Z');
  const sky = {
    neon: ['#100f44', '#3e247f', '#ef56be', '#ffb09b'],
    dunas: ['#16376d', '#b26082', '#ffae66', '#ffe298'],
    coral: ['#8eece7', '#16b8c8', '#285ab2', '#142462'],
    cerezos: ['#8059aa', '#f891be', '#ffdfa3', '#fed6cc'],
    polar: ['#081535', '#132762', '#1b6c93', '#9efae2'],
    pradera: ['#2484c2', '#75d1e3', '#ffefb1', '#ffe195'],
    volcan: ['#190f38', '#6d2255', '#de4145', '#ffb75a'],
    puerto: ['#18467f', '#5b87c0', '#ed9da1', '#ffd394'],
  }[id];
  let defs = gradient('sky', sky);
  let art = shape('url(#sky)', 'M0 0H800V' + (id === 'coral' ? 450 : 317) + 'H0Z');
  if (id === 'neon') {
    defs += gradient('sun', ['#fff2a9', '#ff6385', '#f43eea']) + gradient('towers', ['#493c99', '#181451']);
    art += twinkle('#ffeaff') + dot(578, 163, 122, '#fe92cb', 0.18) + dot(578, 163, 95, 'url(#sun)');
    art += shape(
      '#bd4d9b',
      repeat(6, (i) => `M478 ${167 + i * 14}h200v${i + 1}H478Z`),
      0.5,
    );
    const tower = (x, h, c) => {
      const w = 25 + n(35);
      return place(
        x,
        338 - h,
        shape(c, `M0 0h${w}v${h + 120}H0ZM6 0v-8h9v8M10 0v-26h2v26`) +
          line('#53edf6', `M0 ${h}V0h${w}`, 2, 0.65) +
          shape(
            '#ff93d7',
            repeat(5, () => `M5 ${n(h)}h${w - 11}v2H5Z`),
            0.75,
          ),
      );
    };
    art += repeat(20, (i) => tower(i * 42 - 12, 68 + n(84), '#71409f'));
    art += repeat(14, (i) => tower(i * 62 - 6, i < 4 || i > 10 ? 90 + n(119) : 38 + n(38), 'url(#towers)'));
    art += place(
      148,
      276,
      shape('#151447', 'M-18 18-7-72H8L17 20Z M-2-118H2V0H-2Z') +
        line('#71fff9', 'M0-165V0', 2) +
        shape('#1c1648', 'M-34-89H34L17-64H-17Z') +
        line('#ff73db', 'M-34-88H34M-25-77H25', 5),
    );
    art += shape('#101135', 'M0 329H800V450H0Z') + reflection('#7159ce', 334);
    art +=
      shape('#130d35', 'M0 283Q405 354 800 276V293Q405 376 0 302ZM157 308H180V450H157ZM656 308H679V450H656Z') +
      line('#6ffaff', 'M0 283Q405 354 800 276', 3) +
      line('#fa66d3', 'M0 298Q405 372 800 290', 3);
    art += place(
      530,
      299,
      shape('#efe6fc', 'M0 0V-16H137L168 0Z') +
        shape(
          '#522682',
          repeat(8, (i) => `M${6 + i * 17} -13h13v10h-13z`),
        ),
      1,
      -7,
    );
  } else if (id === 'dunas') {
    art += twinkle('#fff6de', 122) + dot(270, 177, 105, '#ffdc94', 0.22) + dot(270, 177, 87, '#ffecad');
    art +=
      shape('#ae5060', 'M0 244 84 189 190 236 292 213 393 239 522 153 652 237 769 172 800 193V324H0Z') +
      shape('#f28b5a', 'M446 203 522 153 491 222ZM628 241 769 172 732 221Z');
    art +=
      shape('#ffbe60', 'M0 252Q146 212 381 276Q558 310 800 216V450H0Z') +
      shape('#c95846', 'M0 252Q151 212 381 276Q86 251 18 345Z') +
      shape('#ee7744', 'M0 286Q183 362 431 286Q637 224 800 302V450H0Z') +
      shape('#9d3646', 'M195 338Q362 283 617 263Q340 317 307 426L0 447Z') +
      shape('#622846', 'M0 357Q215 391 417 340T800 322V450H0Z');
    const balloon =
      shape('#74233f', 'M-12 22H12L5 39H-5ZM-6 41H6V48H-6Z') +
      dot(0, 0, 28, '#98184c') +
      shape('#fff2b0', 'M0-28C-18-28-31 3-8 27H8C30 3 18-28 0-28Z') +
      shape('#ee5b3d', 'M0-28C-9-28-9 5-3 27H3C9 5 9-28 0-28Z');
    art +=
      place(600, 150, balloon, 1.55, -8) + place(684, 93, balloon, 0.68, 8) + place(117, 190, balloon, 0.53);
  } else if (id === 'coral') {
    art += shape(
      '#cafff6',
      repeat(11, (i) => `M${100 + i * 78} 0h${16 + n(60)}l-209 385h-100Z`),
      0.11,
    );
    const coral = line(
      '#ff8385',
      'M0 0q-5-61-4-107M0-27Q-40-32-43-65M0-48Q40-57 26-100M-4-66Q-25-73-20-92M-37-45L-63-54M30-75L48-89',
      11,
    );
    const reef = shape('#1c4b9a', 'M0 181Q76 238 122 283Q159 330 227 312Q368 334 403 430H0Z');
    art +=
      reef +
      place(800, 0, reef.replace('181', '155'), '-1 1') +
      place(77, 336, coral, 1.4, 15) +
      place(665, 361, coral, 1.26, -20);
    art += shape('#122d68', 'M0 276Q74 358 176 336T408 394Q565 383 653 324Q744 348 800 216V450H0Z');
    const jelly =
      repeat(6, (i) => line('#edfaff', `M${-39 + i * 15} 4q-7 28 7 49t-5 ${30 + n(64)}`, 3, 0.65)) +
      shape('#e89bf0', 'M-57 1C-55-75 57-73 58 1Q47 18 27 5Q8 20-12 4Q-36 20-57 1Z', 0.9) +
      line('#fff0fa', 'M-46-14Q-32-52 8-45', 5) +
      dot(29, -20, 6, '#ffecff');
    art += place(606, 157, jelly, 1.08, 16) + place(711, 107, jelly, 0.56, -14);
    const fish =
      shape('#ffc077', 'M-21 0Q6-20 20-2L35-11V11L20 2Q6 20-21 0Z') +
      line('#fff9ed', 'M-1-9V9M11-7V7', 5) +
      dot(-10, -2, 2, '#242039');
    art +=
      place(168, 173, fish, 1.14, -12) +
      place(247, 214, fish, 0.9, 5) +
      place(196, 230, fish, 0.66, 13) +
      repeat(22, () => dot(n(800), n(391), n(4) + 1, '#deffff', 0.55));
  } else if (id === 'cerezos') {
    art += dot(558, 148, 73, '#fff0c6') + place(210, 129, cloud, 0.8) + place(471, 173, cloud, 1.2);
    art +=
      shape('#965892', 'M0 226 156 168 300 243 491 185 600 248 748 196 800 222V450H0Z') +
      shape('#ffc1d1', 'M0 256H800V450H0Z') +
      reflection('#fff8eb', 256);
    art += place(
      619,
      245,
      shape('#501e4e', 'M-18 0V-100H18V0ZM-1-143H1V0H-1Z') +
        repeat(4, (i) =>
          place(
            0,
            -21 - 24 * i,
            shape('#582457', 'M-53 0Q-22-2 0-20Q23-2 53 0Q0 12-53 0') + line('#ffe5a9', 'M-14 9H14', 6),
            1 - 0.13 * i,
          ),
        ),
    );
    art +=
      line('#772253', 'M0 349Q402 155 800 339', 20) +
      line('#ec425f', 'M0 307Q402 113 800 297', 6) +
      shape(
        '#b8345a',
        repeat(20, (i) => `M${i * 42} ${Math.round(204 + (i - 9.5) ** 2 * 1.04)}h6v54h-6Z`),
      );
    art +=
      shape('#552344', 'M0 450V36L54 74 81 142 199 77 98 159 196 104 117 181 44 208 83 450Z') +
      repeat(76, () => dot(n(316), n(132) - 15, n(34) + 10, ['#ef578a', '#ff9ec1', '#ffcad3'][n(3)])) +
      shape(
        '#fff2ef',
        repeat(52, () => `M${n(800)} ${n(395)}q8 0 6-6q-7-1-6 6`),
        0.9,
      );
  } else if (id === 'polar') {
    defs += gradient('north', ['#40327f00', '#30dced55', '#4dffbd', '#f1ffdf']);
    art +=
      twinkle('#fff') +
      shape('url(#north)', 'M0 0H800V84C504 283 516 7 256 158Q96 241 0 118Z', 0.9) +
      shape('url(#north)', 'M0 0H800V179C711 254 551 78 369 183Q228 245 0 187Z', 0.55);
    art +=
      shape('#265782', 'M0 280 110 137 231 235 359 171 481 265 623 201 710 133 800 217V450H0Z') +
      shape(
        '#c6edfb',
        'M36 231 110 137 175 191 114 165 129 194 97 174ZM670 166 710 133 796 213 729 173 713 180 693 159Z',
      );
    art +=
      shape('#3489b0', 'M0 283H800V450H0Z') +
      reflection('#73feea', 285) +
      shape('#122d51', 'M0 192 132 238 251 290 0 337ZM800 210 701 242 644 274 800 323Z') +
      shape(
        '#b6eaf4',
        'M0 335 216 306 423 336 255 359 410 450H0ZM800 303 709 289 480 339 652 358 387 450H800Z',
      );
    art += place(
      166,
      278,
      shape('#18224f', 'M-45 0V-45L0-79 45-45V0Z') +
        line('#e4fffd', 'M-53-39 0-83 53-39', 10) +
        shape('#ffc65b', 'M-27-33H-6V-13H-27ZM9-33H28V0H9Z'),
    );
  } else if (id === 'pradera') {
    art +=
      dot(236, 122, 69, '#fff5cc') +
      place(62, 122, cloud, 1.44) +
      place(390, 100, cloud, 0.9) +
      place(644, 158, cloud, 1.21) +
      place(310, 159, birds);
    art +=
      shape('#47878a', 'M0 254 93 183 229 238 436 185 552 241 702 161 800 184V450H0Z') +
      shape('#a8d56e', 'M0 240Q192 197 435 267T800 199V450H0Z') +
      shape('#64ad5a', 'M0 294Q231 324 431 247T800 276V450H0Z') +
      shape('#ffe796', 'M326 450Q489 376 412 326T541 248Q374 301 459 326T492 450Z') +
      shape('#265954', 'M0 304Q289 315 356 450H0ZM800 304Q556 323 519 450H800Z');
    const mill =
      shape('#ffedc7', 'M-27 0L-16-94H16L27 0Z') +
      shape('#bb3d3f', 'M-28-83 0-123 28-83Z') +
      shape('#51393d', 'M-6 0V-26H6V0Z') +
      repeat(4, (i) =>
        place(
          0,
          -86,
          shape('#573446', 'M-2 0H2V-68H-2Z') + shape('#fffef2', 'M1-27H16V-70H1Z'),
          1,
          28 + 90 * i,
        ),
      ) +
      dot(0, -86, 7, '#793a42');
    art += place(603, 258, mill, 1.14) + place(156, 260, mill, 0.69);
    art += repeat(90, () => dot(n(800), 323 + n(136), 2 + n(5), ['#fafaad', '#ffbd44', '#fffaf1'][n(3)]));
  } else if (id === 'volcan') {
    defs += gradient('lava', ['#fff993', '#ff9939', '#f43b16']);
    art +=
      twinkle('#ffdab2') +
      dot(206, 202, 134, '#ff995a', 0.16) +
      dot(546, 122, 68, '#ec6072') +
      shape('#502048', 'M0 296 73 190 205 256 360 193 512 277 651 139 800 231V450H0Z') +
      shape('#311e3e', 'M0 254 81 230 154 136 229 136 323 237 557 310 719 222 800 241V450H0Z');
    art +=
      shape(
        'url(#lava)',
        'M153 136H231L301 226 234 180 249 207 217 173 239 235 199 180 171 159 124 215 137 180 85 228Z',
      ) +
      shape('url(#lava)', 'M157 135 142 82 181 128 186 59 204 125 241 82 225 134Z') +
      shape(
        '#ffc361',
        repeat(51, () => `M${82 + n(211)} ${25 + n(142)}l6 7 -5-2Z`),
      );
    art +=
      shape('url(#lava)', 'M0 314 367 292 264 304 654 306 414 320 705 339 479 360 800 404V450H0Z') +
      shape(
        '#130e2b',
        'M0 286 214 249 383 315 79 342 376 337 615 450H0ZM800 266 642 290 504 330 776 355 639 374 800 405Z',
      );
    art += line('#ee4e51', 'M354 48 480 109M435 66 528 112M605 67 742 133', 2);
  } else {
    defs += gradient('sea', ['#ba80aa', '#275482', '#102c58']);
    art +=
      dot(259, 199, 65, '#fff3b8') +
      place(155, 142, cloud, 0.55) +
      place(369, 103, cloud, 1.04) +
      place(312, 167, birds, 1.3);
    art +=
      shape('#845b8c', 'M0 196 73 162 252 264 457 234 678 263 800 202V305H0Z') +
      shape('url(#sea)', 'M0 264H800V450H0Z') +
      reflection('#ffdda0', 273);
    art += shape('#2a3158', 'M800 190 706 236 576 244 505 303 710 328 584 407 800 450Z');
    art += place(
      633,
      252,
      shape('#fff4ed', 'M-27 0L-16-125H16L27 0Z') +
        shape('#b3314f', 'M-20-87H20L23-60H-22ZM-26-21H26L28 0H-28Z') +
        shape('#201c47', 'M-28-126H28V-117H-28ZM-24-153 0-178 24-153ZM-18-153H18V-126H-18Z') +
        shape('#fff4a1', 'M-13-151H13V-130H-13Z') +
        shape('#ffe5a4', 'M0-151-375-218V-91L0-130Z', 0.3),
    );
    const sail = shape('#181d42', 'M-44 0H41L32 14H-29Z') + shape('#fff3cd', 'M-5-97V-5H-43ZM2-68V-5H35Z');
    art += place(218, 305, sail, 0.83) + place(119, 276, sail, 0.39);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450"><defs>${defs}</defs>${art}</svg>`;
}
