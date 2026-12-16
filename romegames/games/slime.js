export function create({ c, beep, keys, pointer, end, rect, sky, circle }) {
  let x = 480,
    y = 406,
    vy = -816,
    vx = 0,
    alt = 0,
    time = 0;
  let islands = [
    { x: 480, y: 432, w: 206, s: 0 },
    { x: 635, y: 309, w: 164, s: 0 },
    { x: 465, y: 189, w: 163, s: 0 },
    { x: 292, y: 74, w: 145, s: 0 },
  ];
  function add() {
    const p = islands.at(-1),
      dir = p.x > 710 ? -1 : p.x < 250 ? 1 : Math.random() > 0.5 ? 1 : -1;
    islands.push({
      x: p.x + dir * (105 + Math.random() * 88),
      y: p.y - 98 - Math.random() * 33,
      w: Math.max(98, 175 - alt * 0.008),
      s: Math.random() < 0.4 ? (Math.random() - 0.5) * 155 : 0,
    });
  }
  function cloud(x, y, s) {
    circle(x, y, 40 * s, '#ffffffaa');
    circle(x + 42 * s, y - 22 * s, 51 * s, '#ffffffaa');
    circle(x + 97 * s, y, 35 * s, '#ffffffaa');
  }
  return {
    tip: 'Mantén pulsado un lado o usa ← y →',
    get score() {
      return Math.floor(alt / 9);
    },
    step(dt) {
      time += dt;
      const dir = pointer.held
        ? pointer.x < 480
          ? -1
          : 1
        : Number(keys.has('right')) - Number(keys.has('left'));
      vx += (dir * 465 - vx) * Math.min(1, dt * 18);
      x = Math.max(28, Math.min(932, x + vx * dt));
      const last = y + 26;
      vy += 1860 * dt;
      y += vy * dt;
      for (const p of islands) {
        p.x += p.s * dt;
        if ((p.x > 857 && p.s > 0) || (p.x < 103 && p.s < 0)) p.s *= -1;
        if (vy >= 0 && last <= p.y && y + 26 >= p.y && Math.abs(p.x - x) < p.w / 2 + 17) {
          vy = -816;
          y = p.y - 26;
          beep(320, 0.15, 1.9);
        }
      }
      if (y < 215) {
        const dy = 215 - y;
        y = 215;
        alt += dy;
        islands.forEach((p) => (p.y += dy));
        islands = islands.filter((p) => p.y < 590);
        if (islands.at(-1).y > 0) add();
      }
      if (y > 578) end();
    },
    draw(t) {
      sky('#309df4', '#91e2ff', '#fff5ca');
      circle(730, 100, 58, '#ffeda5');
      for (let j = 0; j < 8; j++)
        cloud(((j * 317 + time * 12) % 1200) - 180, ((j * 107 + alt * 0.17) % 700) - 80, j % 2 ? 1 : 0.72);
      for (const p of islands) {
        const left = p.x - p.w / 2;
        rect(left + 13, p.y + 6, p.w - 26, 40, 17, '#9f5e35');
        rect(left + 28, p.y + 35, p.w - 56, 23, 16, '#84412d');
        rect(left, p.y, p.w, 23, 13, p.s ? '#159f99' : '#379632');
        rect(left, p.y - 3, p.w, 14, 7, p.s ? '#49ffdc' : '#a4ec39');
        for (let n = 0; n < 5; n++) circle(left + 26 + n * 11, p.y + 28 + (n % 2) * 6, 4, '#bd7544');
      }
      c.save();
      c.translate(x, y);
      c.scale(1 + Math.cos(t * 8) * 0.04, 1 + Math.abs(vy) * 0.00006);
      rect(-35, -29, 70, 55, 24, '#3fa91e');
      rect(-32, -34, 64, 54, 29, '#b1f522');
      circle(-13, -21, 5, '#efffb2');
      circle(-12, -5, 5, '#151b30');
      circle(12, -5, 5, '#151b30');
      c.beginPath();
      c.arc(0, 4, 8, 0, Math.PI);
      c.fillStyle = '#360f24';
      c.fill();
      c.restore();
    },
  };
}
