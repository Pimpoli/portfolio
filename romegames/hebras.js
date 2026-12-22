import * as T from './three-core.js?v=2';

// Hebras, brillo y degradado del pelo, todo por cuentas: no hay texturas.
// hebra = [sitio a lo ancho del mechón, sitio a lo largo de 0 a 1] y hilo = hacia dónde va el pelo en cada vértice
const cuentas = `varying vec2 vHebra;
varying vec3 vHilo;
uniform vec3 raiz;
uniform float mezcla;
float azar(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float raya(float x) {
  float i = floor(x), f = fract(x);
  // Muy de lejos no se distinguen: se quedan en su media para que no parpadeen
  return mix(mix(azar(i), azar(i + 1.0), f * f * (3.0 - 2.0 * f)), 0.5, smoothstep(0.35, 1.0, fwidth(x)));
}
float hebras() {
  float x = vHebra.x + 0.012 * sin(vHebra.y * 9.0 + floor(vHebra.x));
  return raya(x * 13.0) * 0.45 + raya(x * 34.0 + 7.0) * 0.35 + raya(x * 80.0 + 3.0) * 0.2;
}
`;
const color = `#include <color_fragment>
float hay = step(0.5, vHebra.x);
float pelito = hay > 0.5 ? hebras() : 0.5;
if (mezcla > 0.5) diffuseColor.rgb *= mix(raiz / max(diffuse, vec3(0.002)), vec3(1.0), smoothstep(0.6, 0.92, vHebra.y + (pelito - 0.5) * 0.42));
`;

export function strands(material, base, flat) {
  const antes = material.onBeforeCompile,
    clave = material.customProgramCacheKey();
  material.customProgramCacheKey = () => 'hebras' + (flat ? clave : '');
  material.onBeforeCompile = (shader, renderer) => {
    antes?.call(material, shader, renderer);
    shader.uniforms.raiz = { value: new T.Color(base || '#000') };
    shader.uniforms.mezcla = { value: base ? 1 : 0 };
    shader.vertexShader = ('attribute vec2 hebra;\nattribute vec3 hilo;\nvarying vec2 vHebra;\nvarying vec3 vHilo;\n' + shader.vertexShader).replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvHebra = hebra;\nvHilo = normalMatrix * hilo;',
    );
    shader.fragmentShader = cuentas + shader.fragmentShader;
    if (flat) {
      // En 2D, unas pocas rayas y un brillo de borde duro, como en los dibujos
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `${color}
diffuseColor.rgb *= 1.0 - hay * 0.16 * smoothstep(0.62, 0.7, pelito);
float t2 = dot(normalize(vHilo + 0.0001), normalize(vec3(-0.2, 0.62, 0.76))) + (pelito - 0.5) * 0.35;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), hay * 0.22 * (1.0 - smoothstep(0.1, 0.13, abs(t2))) * smoothstep(0.75, 0.85, vColor.r));`,
      );
      return;
    }
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `${color}
// Las hebras cambian el tono y lo que está en sombra se queda con más color, no gris
diffuseColor.rgb *= 1.0 + hay * (pelito - 0.5) * 0.6;
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 0.001), hay * 0.5 * (1.0 - vColor.r));`,
      )
      .replace(
        '#include <opaque_fragment>',
        `#if NUM_DIR_LIGHTS > 0
if (hay > 0.5) {
  // Brillo del pelo: una banda cruzada al mechón, y otra más ancha con su color
  vec3 hilo = normalize(vHilo + 0.0001), medio = normalize(directionalLights[0].direction + geometryViewDir);
  float a = dot(normalize(hilo + normal * (0.1 + (pelito - 0.5) * 0.7)), medio);
  float b = dot(normalize(hilo - normal * (0.16 - (pelito - 0.5) * 0.7)), medio);
  float da = smoothstep(-0.1, 0.5, dot(normal, directionalLights[0].direction)) * smoothstep(0.5, 0.95, vColor.r);
  outgoingLight += da * (pow(max(0.0, 1.0 - a * a), 44.0) * 0.17 * mix(diffuseColor.rgb, vec3(1.0), 0.25) + pow(max(0.0, 1.0 - b * b), 12.0) * 0.3 * diffuseColor.rgb);
}
#endif
#include <opaque_fragment>`,
      );
  };
  return material;
}

// Dirección del pelo en cada vértice: hacia donde crece el largo, media de sus triángulos
export function grain(v, i, h) {
  const out = new Float32Array(v.length);
  for (let k = 0; k < i.length; k += 3) {
    const [a, b, c] = [i[k], i[k + 1], i[k + 2]];
    const u1 = h[b * 2] - h[a * 2],
      u2 = h[c * 2] - h[a * 2],
      s1 = h[b * 2 + 1] - h[a * 2 + 1],
      s2 = h[c * 2 + 1] - h[a * 2 + 1];
    const det = u1 * s2 - u2 * s1;
    if (Math.abs(det) < 1e-9) continue;
    const g = [0, 1, 2].map((x) => ((v[c * 3 + x] - v[a * 3 + x]) * u1 - (v[b * 3 + x] - v[a * 3 + x]) * u2) / det);
    const size = Math.hypot(...g) || 1;
    for (const w of [a, b, c]) for (let x = 0; x < 3; x++) out[w * 3 + x] += g[x] / size;
  }
  return out;
}
