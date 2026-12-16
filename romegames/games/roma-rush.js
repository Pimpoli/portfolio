const landscape = new Image();
landscape.src = new URL('../../img/ROME-Arte.webp', import.meta.url).href;
export const ready = () => landscape.decode().catch(() => {});
export function create({ c, beep, end, rect, sky, circle, coin }) {
  let height = 0,
    speedY = 0,
    jumps = 0,
    meters = 0,
    bonus = 0,
    scroll = 0;
  let fences = [{ x: 735, h: 72 }],
    coins = [];
  function arc(x) {
    for (let i = -2; i <= 2; i++) coins.push({ x: x + i * 58, y: 240 + i * i * 21 });
  }
  arc(735);
  function runner(t) {
    c.save();
    c.translate(187, 403 - height);
    const stride = jumps ? 0.9 : Math.sin(t * 18),
      bounce = jumps ? 0 : Math.abs(stride) * 4;
    c.rotate(jumps ? -0.15 : 0.08);
    c.translate(0, -bounce);
    c.fillStyle = '#ff5123';
    c.beginPath();
    c.moveTo(0, -21);
    c.lineTo(-81, -41 + Math.sin(t * 13) * 8);
    c.lineTo(-61, -26);
    c.lineTo(-80, -16);
    c.lineTo(-6, -8);
    c.closePath();
    c.fill();
    for (const side of [-1, 1]) {
      const foot = stride * side * 18;
      rect(-10 + foot, 9, 19, 24, 7, '#354e71');
      rect(-12 + foot, 24, 29, 16, 7, side === 1 ? '#f7f9ff' : '#aac0dc');
      rect(-12 + foot, 34, 29, 6, 3, '#fa711c');
    }
    rect(-20, -25, 42, 46, 17, '#ecf6ff');
    rect(-17, -20, 37, 8, 5, '#ff5829');
    rect(-28 - stride * 13, -12, 20, 24, 9, '#91adca');
    circle(-18 - stride * 13, 9, 11, '#f9fcff');
    rect(-33, -80, 72, 58, 26, '#9eb6d7');
    rect(-31, -82, 69, 54, 24, '#fcfdff');
    rect(-7, -82, 12, 26, 4, '#ff7722');
    rect(-15, -68, 56, 37, 16, '#102035');
    rect(0, -60, 8, 20, 5, '#31ffff');
    rect(24, -60, 8, 20, 5, '#31ffff');
    circle(-28, -48, 12, '#36516a');
    circle(-28, -48, 8, '#ff8d29');
    c.restore();
  }
  return {
    tip: 'Toca o pulsa espacio para saltar',
    get score() {
      return Math.floor(meters) + bonus;
    },
    input(k) {
      if (['up', 'action', 'touch'].includes(k) && jumps < 2) {
        speedY = 745;
        jumps++;
        beep(jumps === 1 ? 340 : 520, 0.12, 1.9);
      }
    },
    step(dt) {
      const dx = Math.min(660, 345 + meters * 0.42) * dt;
      meters += dx / 22;
      scroll += dx;
      speedY -= 1810 * dt;
      height += speedY * dt;
      if (height <= 0) {
        height = 0;
        jumps = 0;
        speedY = 0;
      }
      fences.forEach((o) => (o.x -= dx));
      fences = fences.filter((o) => o.x > -55);
      const last = fences.at(-1);
      if (!last || last.x < 520) {
        const x = Math.max(1080, (last?.x || 400) + 610 + Math.random() * 330);
        fences.push({ x, h: 55 + Math.random() * 55 });
        arc(x);
      }
      for (const o of fences)
        if (Math.abs(o.x - 187) < 37 && height < o.h - 6) {
          end();
          return;
        }
      coins = coins.filter((o) => {
        o.x -= dx;
        if (Math.abs(o.x - 187) < 39 && Math.abs(o.y - (385 - height)) < 64) {
          bonus += 10;
          beep(760, 0.12, 1.6);
          return false;
        }
        return o.x > -30;
      });
    },
    draw(t) {
      sky('#68c9f7', '#fee0a4');
      if (landscape.naturalWidth) {
        for (let x = -((scroll * 0.18) % 1440); x < 960; x += 1440) c.drawImage(landscape, x, 0, 1440, 480);
      }
      rect(0, 443, 960, 97, 0, '#7d372f');
      for (let j = 0; j < 4; j++) {
        for (let x = -(scroll % 78) - (j % 2) * 39; x < 960; x += 78) {
          rect(x, 447 + j * 26, 75, 22, 5, '#bb553a');
          rect(x, 447 + j * 26, 75, 7, 4, '#f58c57');
        }
      }
      rect(0, 443, 960, 7, 1, '#ffdc9e');
      for (const o of fences) {
        rect(o.x - 22, 443 - o.h, 44, o.h, 5, '#623f44');
        rect(o.x - 18, 448 - o.h, 36, o.h - 5, 4, '#d74d38');
        for (let y = 451 - o.h; y < 433; y += 25) rect(o.x - 16, y, 32, 10, 2, '#fff4d9');
        rect(o.x - 25, 441 - o.h, 50, 8, 2, '#ffb846');
      }
      coins.forEach((o) => coin(o.x, o.y));
      runner(t);
    },
  };
}
