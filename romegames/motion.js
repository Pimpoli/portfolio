// Ciclos de frente y tres cuartos. En el saludo, el codo sigue al hombro y la mano se asienta al bajar.
// A 30 fps, reposo 96 cuadros, dos pasos 30, saludo 90 y pasos de baile 60.
const tau = 2 * Math.PI;
export const cycles = [3.2, 1, 3, 2];
function ease(x) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}
export function pose(kind, t) {
  const u = (t / cycles[kind]) % 1,
    f = tau * u,
    sin = Math.sin,
    cos = Math.cos;
  const prep = kind === 2 ? ease((u - 0.035) / 0.19) * (1 - ease((u - 0.725) / 0.225)) : 0;
  const walk = kind === 1,
    dance = kind === 3,
    bob = sin(f - 0.4);
  const x = {
    nod: 0.036 * sin(f),
    halo: 0.044 * sin(f),
    lift: walk ? 0.055 * Math.cos(2 * f) : dance ? 0.054 - 0.068 * cos(2 * f) : 0.022 * bob,
    lean: dance ? 0.16 * sin(f) : walk ? 0.045 * sin(f) : -0.057 * prep + 0.018 * sin(f - 0.3),
    turn: walk ? 0.15 * cos(f) : dance ? 0.25 * cos(f) : -0.14 * prep + 0.05 * bob,
    head: dance ? -0.13 * sin(f - 0.5) : 0.11 * prep + 0.043 * sin(f - 0.55),
    side: dance ? 0.105 * sin(f) : walk ? 0.04 * sin(f) : 0.014 * bob,
  };
  for (const i of [-1, 1]) {
    const sign = i === 1 ? 'R' : 'L',
      foot = Math.max(0, i * sin(f));
    x['stride' + sign] = walk ? 0.55 * i * cos(f) : dance ? -0.13 * foot : -0.015;
    x['knee' + sign] = walk ? 0.64 * foot * foot : dance ? 0.24 * foot : 0.03;
    x['lift' + sign] = walk ? 0.155 * foot * foot : dance ? 0.14 * foot * foot : 0;
    x['swing' + sign] = walk
      ? -0.56 * i * cos(f - 0.16)
      : dance
        ? -0.45 + 0.38 * i * sin(f)
        : -0.08 + 0.04 * i * sin(f - 0.18);
    x['arm' + sign] =
      0.17 +
      0.022 * sin(f - 0.3 * i) +
      (dance ? 0.91 + 0.84 * i * sin(f) : 0) +
      (i === 1 ? prep * (1.97 + 0.17 * sin(f * 3)) : 0);
    x['elbow' + sign] = i === 1 ? prep * (0.64 + 0.42 * sin(f * 3 - 0.4)) : 0;
  }
  return x;
}
export function mixPose(a, b, f) {
  const result = {};
  for (const k in b) result[k] = a[k] + (b[k] - a[k]) * ease(f);
  return result;
}

// Los cuatro ciclos se comparten entre los dos cuerpos y las dos proyecciones.
// En R6 la extremidad es rígida. En R15 la rodilla se flexiona y el tobillo
// compensa esa inclinación para mantener el pie de apoyo sobre el suelo.
export const studioScale = (rig) => (rig === 6 ? 0.75 : 0.7);

export function limbPose(p, rig, sign, classic = false) {
  const side = sign === 'R' ? 1 : -1;
  const stride = p['stride' + sign],
    knee = p['knee' + sign],
    elbow = p['elbow' + sign];
  const lift = p['lift' + sign];
  const block = rig === 6;
  const thigh = block ? stride : stride - 0.46 * knee;
  const shin = thigh + knee;
  // Del pivote al suelo, proyectando cada segmento sobre la vertical.
  const legHeight = classic
    ? studioScale(rig) *
        (block
          ? 2 * Math.cos(thigh) + 0.5 * Math.abs(Math.sin(thigh))
          : 0.9207 * Math.cos(thigh) + 1.0098 * Math.cos(shin) + 0.262) +
      (block ? 0.004 : 0.006)
    : block
      ? 1.386 * Math.cos(thigh) + 0.093 * Math.sin(thigh) + 0.4405 * Math.abs(Math.sin(thigh)) + 0.004
      : 0.369 + 0.54 * Math.cos(thigh) + 0.481 * Math.cos(shin);
  return {
    swing: p['swing' + sign],
    arm: side * (p['arm' + sign] + (block ? 0.42 * elbow : 0)),
    elbow: block ? 0 : side * elbow,
    wrist: block ? 0 : 0.14 * side * elbow,
    hip: thigh,
    knee: block ? 0 : knee,
    ankle: block ? 0 : -shin,
    y: legHeight + lift,
  };
}
