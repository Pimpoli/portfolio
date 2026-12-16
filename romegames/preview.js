import { drawing } from './drawing.js';

const frameMs = 1000 / 30;
const step = 1 / 120;

const jumps = [1.14, 2.98, 3.58, 4.95, 5.57, 6.86, 7.46];
const lanes = [
  [1.55, 'right'],
  [2.4, 'left'],
  [2.9, 'left'],
  [3.9, 'right'],
  [4.8, 'right'],
  [5.8, 'left'],
  [6.4, 'left'],
  [7.4, 'right'],
];
const sequence = ['right', 'left', 'left', 'right', 'right', 'left', 'right', 'left'];
const pattern = [
  [0, 0],
  [1, -1],
  [1, 1],
  [0, 1],
  [-1, 0],
  [0, -1],
  [0, 0],
];

// These inputs only reach a private instance of the original game.
function demo(id, create, graphics) {
  const keys = new Set();
  const pointer = { held: false, x: 480, y: 270 };
  let time = 0;
  let ended = false;
  let action = 0;
  let next = 0.75;
  let lastTap = -1;

  const game = create({
    ...graphics,
    keys,
    pointer,
    beep() {},
    end() {
      ended = true;
    },
  });

  function press(x, y) {
    pointer.x = x;
    pointer.y = y;
    lastTap = time;
    game.input('touch');
  }

  function drive() {
    switch (id) {
      case 'roma-rush': {
        // The first barrier has a fixed position. Later pairs of jumps cover variable gaps.
        if (action < jumps.length && time >= jumps[action]) {
          action++;
          game.input('action');
        }
        break;
      }
      case 'nebula':
        pointer.held = true;
        pointer.y = 260 + Math.sin(2.2 * time - 2.1) * 135;
        break;
      case 'sunset': {
        if (action < lanes.length && time >= lanes[action][0]) {
          game.input(lanes[action][1]);
          action++;
        }
        break;
      }
      case 'slime': {
        // The first three landings go right, left, left.
        const jump = Math.floor(time / 0.69);
        keys.clear();
        if (time % 0.69 < 0.36) keys.add(sequence[jump % sequence.length]);
        break;
      }
      case 'gemas':
        if (time >= next) {
          // The board is random. Single gems do not consume a move, and the game always
          // guarantees at least one valid group among the 56 cells.
          const score = game.score;
          const start = Math.floor(Math.random() * 56);
          for (let i = 0; i < 56 && score === game.score; i++) {
            const cell = (start + i) % 56;
            press(480 + ((cell % 8) - 3.5) * 63, 286 + (Math.floor(cell / 8) - 3) * 63);
          }
          next += 1.15;
        }
        break;
      case 'faroles':
        if (time >= next) {
          const [x, y] = pattern[action++ % pattern.length];
          press(480 + x * 140, 286 + y * 140);
          next += 1.1;
        }
        break;
    }
  }

  return {
    update(dt) {
      time += dt;
      drive();
      game.step?.(dt);
      return ended || time >= 8;
    },
    draw() {
      const c = graphics.c;
      c.save();
      game.draw(time);
      const ripple = (time - lastTap) / 0.42;
      if (ripple < 1) {
        c.globalAlpha = 1 - ripple;
        c.beginPath();
        c.arc(pointer.x, pointer.y, 12 + 31 * ripple, 0, Math.PI * 2);
        c.strokeStyle = '#fff';
        c.lineWidth = 4;
        c.stroke();
      }
      c.restore();
    },
  };
}

export async function preview(canvas, game) {
  const { id } = game;
  if (!/^[a-z0-9-]+$/.test(id)) throw Error('Id');
  const { create, ready } = await import('./games/' + id + '.js');
  await ready?.();
  const c = canvas.getContext('2d', { alpha: false });
  const graphics = { c, ...drawing(c) };
  let run = demo(id, create, graphics);
  let request = null;
  let last;
  let elapsed = 0;

  function tick(now) {
    request = requestAnimationFrame(tick);
    // RAF timestamps are quantized in the browser. Keep one frame per ~33.3 ms.
    if (now - last < frameMs - 0.1) return;
    elapsed += Math.min((now - last) / 1000, 0.08);
    last = now;
    while (elapsed >= step) {
      if (run.update(step)) run = demo(id, create, graphics);
      elapsed -= step;
    }
    run.draw();
  }

  function resume() {
    if (!run || request !== null) return;
    last = performance.now();
    request = requestAnimationFrame(tick);
  }

  function pause() {
    if (request !== null) cancelAnimationFrame(request);
    request = null;
  }

  run.draw();
  resume();
  return {
    pause,
    resume,
    destroy() {
      pause();
      run = null;
    },
  };
}
