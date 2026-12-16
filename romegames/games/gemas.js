import { board } from './board.js';
const palette = ['#eb4b65', '#20dca0', '#ffbe25', '#3c9eff', '#bd6eff'];
export function create({ c, beep, end, rect, sky, circle, pointer, text }) {
  const cols = 8,
    rows = 7,
    b = board(63, cols, rows, pointer);
  const random = () => Math.floor(Math.random() * palette.length);
  const cells = Array.from({ length: b.count }, random);
  let turns = 20,
    score = 0,
    bonus = 0,
    fade = 0;
  function ensureMove() {
    if (!cells.some((a, i) => b.near(i).some((j) => a === cells[j]))) cells[0] = cells[1];
  }
  ensureMove();
  function gem(x, y, k) {
    c.save();
    c.translate(x, y);
    rect(-28, -27, 56, 56, 12, '#161937');
    rect(-26, -27, 52, 52, 12, palette[k]);
    c.fillStyle = '#ffffff65';
    c.beginPath();
    c.moveTo(-22, -21);
    c.lineTo(22, -21);
    c.lineTo(11, -10);
    c.lineTo(-11, -10);
    c.fill();
    c.fillStyle = '#1810404f';
    c.beginPath();
    c.moveTo(-22, 20);
    c.lineTo(22, 20);
    c.lineTo(11, 9);
    c.lineTo(-11, 9);
    c.fill();
    c.fillStyle = '#ffffffaa';
    c.beginPath();
    for (let i = 0; i < k + 3; i++) {
      const a = (2 * Math.PI * i) / (k + 3) - Math.PI / 2;
      c.lineTo(9 * Math.cos(a), 9 * Math.sin(a));
    }
    c.fill();
    circle(-17, -18, 3, '#fff');
    c.restore();
  }
  return {
    get score() {
      return score;
    },
    get info() {
      return turns + ' mov.';
    },
    input(key) {
      const i = b.pick(key);
      if (i < 0) return;
      const group = new Set([i]);
      for (const id of group) for (const n of b.near(id)) if (cells[n] === cells[i]) group.add(n);
      if (group.size < 2) {
        beep(155, 0.1, 0.65);
        return;
      }
      bonus = group.size * group.size * 5;
      score += bonus;
      turns--;
      fade = 1;
      beep(360 + group.size * 58, 0.16, 1.7);
      for (let x = 0; x < cols; x++) {
        let bottom = (rows - 1) * cols + x;
        for (let j = bottom; j >= x; j -= cols)
          if (!group.has(j)) {
            cells[bottom] = cells[j];
            bottom -= cols;
          }
        while (bottom >= x) {
          cells[bottom] = random();
          bottom -= cols;
        }
      }
      ensureMove();
      if (turns === 0) end(true);
    },
    step(dt) {
      fade = Math.max(fade - dt, 0);
    },
    draw(t) {
      sky('#103f50', '#1c736d', '#172342');
      for (let i = 0; i < 60; i++)
        circle((i * 187) % 960, (i * 99 + Math.sin(t + i) * 6) % 540, 2 + (i % 4), '#8ff4d86a');
      b.draw(rect, (i, x, y) => gem(x, y, cells[i]));
      text('Une 2 o más', 113, 220, 26);
      text('del mismo color', 113, 254, 21, '#a6ecca');
      text('Quedan', 845, 207, 24);
      text(turns, 845, 262, 60, '#ffcb44');
      text('movimientos', 845, 311, 22);
      if (fade) {
        c.globalAlpha = fade;
        text('+' + bonus, 112, 300 + fade * 40, 42, '#ffdc71');
      }
    },
  };
}
