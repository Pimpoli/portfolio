export function drawing(c) {
  const rect = (x, y, w, h, r, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const circle = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const text = (s, x, y, px = 24, color = '#fff', align = 'center') => {
    c.fillStyle = color;
    c.font = `700 ${px}px Outfit, sans-serif`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(s, x, y);
  };
  function sky(...colors) {
    const fill = c.createLinearGradient(0, 0, 0, 540);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = fill;
    c.fillRect(0, 0, 960, 540);
  }
  function coin(x, y, r = 15) {
    circle(x, y, r + 2, '#bc630f');
    circle(x, y - 2, r, '#ffe66c');
    circle(x, y - 2, r * 0.78, '#ff9f13');
    rect(x - r * 0.17, y - r * 0.56 - 2, r * 0.34, r * 1.12, 3, '#fff7ad');
  }
  return { rect, circle, sky, text, coin };
}
