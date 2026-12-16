export function create({ c, keys, pointer, beep, end, rect, sky, circle }) {
  let y = 274,
    time = 0,
    score = 0,
    lives = 3,
    safe = 0,
    spawn = 0.7,
    vy = 0;
  let rocks = [
    { x: 655, y: 390, r: 50, gem: false, a: 1 },
    { x: 780, y: 200, r: 37, gem: false, a: 0.1 },
    { x: 460, y: 248, r: 21, gem: true, a: 1 },
  ];
  const stars = Array.from({ length: 130 }, () => [
    Math.random() * 980,
    Math.random() * 540,
    0.4 + Math.random() * 1.9,
  ]);
  function ship(t) {
    c.save();
    c.translate(158, y);
    c.rotate(vy / 1100);
    if (safe > 0 && Math.floor(t * 13) % 2) c.globalAlpha = 0.35;
    c.fillStyle = '#ff6442';
    c.beginPath();
    c.moveTo(-27, -12);
    c.lineTo(-89 + Math.sin(t * 47) * 16, 0);
    c.lineTo(-27, 11);
    c.fill();
    rect(-61, -6, 40, 12, 7, '#ffde48');
    rect(-38, -17, 14, 34, 6, '#8795cf');
    for (const s of [-1, 1]) {
      c.fillStyle = '#ff7722';
      c.beginPath();
      c.moveTo(-32, 0);
      c.lineTo(-40, s * 37);
      c.lineTo(15, 0);
      c.fill();
    }
    c.beginPath();
    c.ellipse(1, 0, 39, 20, 0, 0, 7);
    c.fillStyle = '#fffbf5';
    c.fill();
    circle(12, 0, 14, '#263a63');
    circle(12, 0, 10, '#45cfff');
    circle(16, -4, 4, '#fff');
    rect(-24, -18, 7, 36, 4, '#ff8032');
    c.restore();
  }
  return {
    tip: 'Arrastra o usa ↑ y ↓ para pilotar',
    get score() {
      return time * 7 + score;
    },
    get info() {
      return '♥ '.repeat(lives);
    },
    input(key) {
      if (key === 'touch') vy = 0;
    },
    step(dt) {
      time += dt;
      spawn -= dt;
      safe -= dt;
      const dir = Number(keys.has('down')) - Number(keys.has('up'));
      const speed = pointer.held ? Math.max(-540, Math.min(540, (pointer.y - y) * 10)) : dir * 420;
      vy += (speed - vy) * Math.min(1, dt * 17);
      y = Math.max(32, Math.min(508, y + vy * dt));
      if (spawn <= 0) {
        const gem = Math.random() < 0.3;
        rocks.push({
          x: 1030,
          y: 50 + Math.random() * 440,
          r: gem ? 20 : 27 + Math.random() * 36,
          gem,
          a: Math.random() * 7,
        });
        spawn = Math.max(0.34, 0.78 - time * 0.007) + Math.random() * 0.38;
      }
      rocks = rocks.filter((o) => {
        o.x -= dt * Math.min(560, 295 + time * 4);
        o.a += dt * 0.9;
        if (Math.hypot(o.x - 158, o.y - y) < o.r + 18) {
          if (o.gem) {
            score += 40;
            beep(750, 0.17, 1.8);
          } else if (safe <= 0) {
            lives--;
            beep(190, 0.2, 0.4);
            safe = 1.55;
            if (!lives) end();
          }
          return false;
        }
        return o.x > -80;
      });
    },
    draw(t) {
      sky('#0a1233', '#422269', '#101236');
      circle(727, 163, 120, '#843fbd');
      circle(747, 142, 101, '#ba5acc');
      c.save();
      c.translate(727, 163);
      c.rotate(-0.4);
      c.beginPath();
      c.ellipse(0, 0, 193, 36, 0, 0, Math.PI);
      c.strokeStyle = '#e9a1ff';
      c.lineWidth = 10;
      c.stroke();
      c.restore();
      for (const [x, sy, r] of stars) circle(980 - ((x + t * 32 * r) % 980), sy, r, '#cce2ff');
      for (const o of rocks) {
        c.save();
        c.translate(o.x, o.y);
        c.rotate(o.a);
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5,
            r = o.r * (i % 2 ? (o.gem ? 0.44 : 0.87) : 1);
          c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        c.closePath();
        c.fillStyle = o.gem ? '#ffe261' : '#726b99';
        c.fill();
        c.strokeStyle = o.gem ? '#fff6b5' : '#b6acd2';
        c.lineWidth = 3;
        c.stroke();
        if (!o.gem) {
          circle(-0.34 * o.r, -0.2 * o.r, 0.25 * o.r, '#484366');
          circle(0.35 * o.r, 0.3 * o.r, 0.19 * o.r, '#514b74');
        }
        c.restore();
      }
      ship(t);
    },
  };
}
