const paths = {
  home: 'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z',
  library: 'M4 4v16M9 4v16m5-15 5 15',
  build: 'm12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10',
  star: 'm12 2 3 6.4 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1Z',
  play: 'M6 4.6Q6 2 8.6 3.5l12 7.1q2.3 1.4 0 2.8l-12 7.1Q6 22 6 19.4Z',
  pause: 'M7 5h3v14H7zm8 0h3v14h-3z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.1',
  prev: 'm15 6-6 6 6 6',
  next: 'm9 6 6 6-6 6',
  back: 'm10 5-7 7 7 7M3 12h18',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 20a8 5 0 0 1 16 0',
  follow: 'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20a7 5 0 0 1 14 0m0-11h6m-3-3v6',
  check: 'm4 12 5 5L20 6',
  close: 'm6 6 12 12M6 18 18 6',
  up: 'M7 10 11 6l1-4q4 0 3 5l-.5 2H19q3 0 2.4 3l-1.8 7q-.4 2-3 2H7zm0 0H3v11h4',
  heart: 'M12 21 3 12C-2 5 7 0 12 7 17 0 26 5 21 12Z',
  bell: 'M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21q2 2 4 0M12 2V1',
  link: 'M10 14l4-4m-3-3 3-3q3-3 6 0t0 6l-3 3m-4 4-3 3q-3 3-6 0t0-6l3-3',
  game: 'M6 6h12q2 0 3 5l1 6q0 5-6-1H8q-6 6-6 1l1-6q1-5 3-5ZM6 11h4M8 9v4m7-2v.1m3-1.6v.1',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
  restart: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  sound: 'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6m3-9q6 6 0 12',
  mute: 'M3 9h4l5-5v16l-5-5H3Zm13 1 5 5m0-5-5 5',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  bolt: 'M14 2 4 14h7l-1 8L20 9h-7Z',
};
export function icon(k) {
  const filled = ['play', 'pause', 'star', 'bolt'].includes(k);
  return `<svg class="ico ${k}" viewBox="0 0 24 24" aria-hidden="true" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="${filled ? 1.5 : 1.9}"><path d="${paths[k === 'down' ? 'up' : k]}"/></svg>`;
}
