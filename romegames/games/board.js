export function board(size, columns, rows, pointer) {
  const left = (960 - columns * size) / 2,
    top = (540 - rows * size) / 2 + 16;
  const count = columns * rows;
  let selected = -1;
  function index(x, y) {
    return x >= 0 && x < columns && y >= 0 && y < rows ? x + y * columns : -1;
  }
  function near(i) {
    const x = i % columns,
      y = Math.floor(i / columns);
    return [index(x - 1, y), index(x + 1, y), index(x, y - 1), index(x, y + 1)].filter((j) => j >= 0);
  }
  function pick(key) {
    if (key === 'touch') {
      selected = index(Math.floor((pointer.x - left) / size), Math.floor((pointer.y - top) / size));
      return selected;
    }
    if (selected < 0) selected = 0;
    if (key === 'action') return selected;
    const dx = key === 'left' ? -1 : key === 'right' ? 1 : 0,
      dy = key === 'up' ? -1 : key === 'down' ? 1 : 0;
    const moved = index((selected % columns) + dx, Math.floor(selected / columns) + dy);
    if (moved >= 0) selected = moved;
    return -1;
  }
  function draw(rect, fn) {
    rect(left - 8, top - 8, size * columns + 16, size * rows + 16, 21, '#041024b3');
    for (let i = 0; i < count; i++) {
      const x = left + ((i % columns) + 0.5) * size,
        y = top + (Math.floor(i / columns) + 0.5) * size;
      if (selected === i) rect(x - size / 2, y - size / 2, size, size, 12, '#fffde6');
      fn(i, x, y);
    }
  }
  return { count, near, pick, draw };
}
