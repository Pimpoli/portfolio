export function create({ c, pointer, beep, end, rect, sky, circle, coin }) {
  let lane = 1,
    x = 480,
    dist = 0,
    speed = 0.33,
    next = 0.9,
    bonus = 0,
    time = 0;
  let road = [
    { lane: 0, z: 0.67 },
    { lane: 2, z: 0.41 },
    { lane: 1, z: 0.52, prize: true },
  ];
  const X = (n, z) => 480 + (n - 1) * (48 + 226 * z),
    Y = (z) => 165 + 390 * z * z;
  function car(x, y, s, col) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    rect(-64, 4, 128, 21, 10, '#100e23');
    rect(-53, -17, 106, 38, 6, col);
    rect(-45, -13, 90, 24, 4, '#381f4b');
    rect(-63, 1, 126, 35, 7, col);
    rect(-58, 10, 116, 17, 5, '#291c35');
    rect(-58, 33, 22, 12, 4, '#121528');
    rect(36, 33, 22, 12, 4, '#121528');
    rect(-53, 14, 29, 8, 3, '#ffb392');
    rect(24, 14, 29, 8, 3, '#ffb392');
    rect(-12, 20, 24, 10, 2, '#fff4c4');
    c.restore();
  }
  function tree(x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    c.fillStyle = '#311d51';
    c.beginPath();
    c.moveTo(-8, 0);
    c.lineTo(10, -152);
    c.lineTo(11, 0);
    c.fill();
    c.translate(9, -150);
    for (let j = 0; j < 7; j++) {
      c.rotate(0.92);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(42, -32, 81, 13);
      c.quadraticCurveTo(40, 0, 0, 0);
      c.fill();
    }
    c.restore();
  }
  return {
    tip: 'Toca a los lados o usa ← y →',
    get score() {
      return Math.floor(dist * 35) + bonus;
    },
    input(k) {
      const dx = k === 'touch' ? (pointer.x < 480 ? -1 : 1) : k === 'left' ? -1 : k === 'right' ? 1 : 0;
      lane = Math.min(2, Math.max(0, lane + dx));
      if (dx) beep(165, 0.09, 1.45);
    },
    step(dt) {
      time += dt;
      speed = Math.min(0.69, 0.33 + time * 0.006);
      dist += dt * speed;
      next -= dt * speed;
      x += (X(lane, 0.8) - x) * Math.min(1, dt * 12);
      if (next <= 0) {
        const a = Math.floor(Math.random() * 3),
          b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
        road.push({ lane: a, z: 0 });
        if (Math.random() < 0.6) road.push({ lane: b, z: 0, prize: true });
        else if (time > 18) road.push({ lane: b, z: 0 });
        next = 0.49 + Math.random() * 0.2;
      }
      road = road.filter((o) => {
        o.z += dt * speed;
        if (Math.abs(Y(o.z) - 415) < 47 && Math.abs(X(o.lane, o.z) - x) < (o.prize ? 78 : 110)) {
          if (o.prize) {
            bonus += 35;
            beep();
            return false;
          }
          end();
        }
        return o.z < 1.08;
      });
    },
    draw() {
      sky('#662687', '#ff626b', '#ffb058', '#6e397d');
      circle(480, 137, 93, '#ffde78');
      for (let j = 0; j < 6; j++) rect(372, 104 + j * 11, 220, 2 + j / 2, 0, '#ff8a65');
      c.fillStyle = '#872765';
      c.beginPath();
      c.moveTo(0, 238);
      for (let i = 0; i <= 12; i++) c.lineTo(i * 80, 120 + Math.sin(i * 29) * 43 + (i === 6 ? 62 : 0));
      c.lineTo(960, 210);
      c.fill();
      rect(0, 165, 960, 375, 0, '#c5548a');
      for (let j = 0; j < 9; j++) rect(0, 170 + j * j * 3, 960, 2, 0, '#ff958c');
      function strip(n, w, a, b, color) {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(X(n - w, a), Y(a));
        c.lineTo(X(n + w, a), Y(a));
        c.lineTo(X(n + w, b), Y(b));
        c.lineTo(X(n - w, b), Y(b));
        c.closePath();
        c.fill();
      }
      strip(1, 1.6, 0, 1, '#332c4d');
      for (const n of [-0.55, 2.55]) strip(n, 0.04, 0, 1, '#ff98a8');
      for (let i = 0; i < 12; i++) {
        const z = (i / 12 + dist) % 1;
        for (const n of [0.5, 1.5]) strip(n, 0.018, z, z + 0.045, '#ffdfad');
      }
      for (let i = 0; i < 5; i++) {
        const z = (i / 5 + dist) % 1;
        for (const n of [-0.86, 2.86]) tree(X(n, z), Y(z), z * 1.65);
      }
      for (const o of road) {
        const ox = X(o.lane, o.z),
          oy = Y(o.z),
          s = 0.22 + o.z;
        if (o.prize) coin(ox, oy, 24 * s);
        else car(ox, oy, s, o.lane === 0 ? '#47d7d8' : '#979afb');
      }
      car(x, 415, 1.14, '#fa3d47');
    },
  };
}
