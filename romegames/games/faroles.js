import { board } from './board.js';
export function create({ c, beep, end, rect, sky, circle, pointer, text }) {
  let level = 1,
    steps = 0,
    score = 0,
    lights,
    b,
    unit;
  function flip(i) {
    for (const j of [i, ...b.near(i)]) lights[j] = !lights[j];
  }
  function setup() {
    const n = level < 4 ? 3 : level < 8 ? 4 : 5;
    unit = Math.floor(420 / n);
    b = board(unit, n, n, pointer);
    lights = Array(b.count).fill(true);
    const options = lights.map((_, i) => i);
    for (let i = 0; i < level; i++) {
      const pos = level === 1 ? 4 : Math.floor(Math.random() * options.length);
      flip(options.splice(pos, 1)[0]);
    }
    if (lights.every(Boolean)) flip(0);
    steps = 0;
  }
  setup();
  function lantern(lit, x, y) {
    c.save();
    c.translate(x, y);
    c.scale(unit / 100, unit / 100);
    rect(-47, -47, 94, 94, 12, lit ? '#353347' : '#102439');
    if (lit) {
      const halo = c.createRadialGradient(0, 0, 4, 0, 0, 60);
      halo.addColorStop(0, '#ffbb37bb');
      halo.addColorStop(1, '#ffb33300');
      circle(0, 0, 60, halo);
    }
    rect(-25, -27, 50, 53, 17, lit ? '#ffae27' : '#315574');
    rect(-15, -26, 30, 52, 11, lit ? '#ffea7c' : '#396689');
    rect(-19, -31, 38, 7, 3, lit ? '#ffd997' : '#8da8bf');
    rect(-15, 23, 30, 6, 3, lit ? '#ffa927' : '#7a95ad');
    rect(-3, 29, 6, 8, 3, lit ? '#ffae27' : '#476684');
    if (lit) circle(0, -2, 9, '#fffee4');
    c.restore();
  }
  return {
    get score() {
      return score;
    },
    get info() {
      return 'Nivel ' + level;
    },
    input(k) {
      const i = b.pick(k);
      if (i < 0) return;
      steps++;
      flip(i);
      beep(lights[i] ? 521 : 340, 0.15, 1.4);
      if (lights.every(Boolean)) {
        score += Math.max(50, 500 - 10 * Math.max(0, steps - level));
        if (level === 10) {
          end(true);
          return;
        }
        level++;
        setup();
        beep(680, 0.27, 1.7);
      }
    },
    draw(t) {
      sky('#080d2a', '#155765', '#082933');
      for (let i = 0; i < 90; i++)
        circle(
          ((i * 319) % 960) + Math.sin(t + i) * 7,
          ((71 * i) % 540) + 6 * Math.cos(t + i),
          1 + (i % 3),
          '#feee8f9c'
        );
      b.draw(rect, (i, x, y) => lantern(lights[i], x, y));
      text('Nivel', 125, 202, 23);
      text(level + ' / 10', 125, 258, 46, '#ffcf53');
      text(steps + ' toques', 125, 309, 23);
      text('Enciende todos', 833, 353, 23);
      text('los faroles', 833, 384, 23);
      c.save();
      c.translate(832, 248);
      c.fillStyle = '#ff8533';
      c.beginPath();
      for (const [x, y] of [
        [-61, -72],
        [-12, -36],
        [12, -36],
        [61, -72],
        [54, 11],
        [0, 51],
        [-54, 11],
      ])
        c.lineTo(x, y);
      c.closePath();
      c.fill();
      for (const side of [-1, 1]) {
        circle(25 * side, 10, 17, '#fff4ce');
        circle(22 * side, 3, 6, '#14223b');
      }
      circle(0, 24, 7, '#202738');
      c.restore();
    },
  };
}
