import * as T from './three-core.js?v=2';

// Vista 2D: el modelo sigue siendo 3D y el shader lo aplasta en el eje que mira la cámara.
// Se hace al final, con los huesos y la animación ya puestos, y todos usan el mismo centro.
const fondo = 0.04; // Cuánto fondo se conserva, para que la ropa siga delante del cuerpo
const centro = { value: -10 }; // La cámara siempre está a 10 del personaje
export const modo = { trazo: true };

const aplasta = `mvPosition.z = centro + (mvPosition.z - centro) * ${fondo};
gl_Position = projectionMatrix * mvPosition;`;

export function flatten(material) {
  const tonos = modo.trazo;
  material.customProgramCacheKey = () => 'plano' + tonos;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.centro = centro;
    shader.vertexShader = ('uniform float centro;\nvarying vec3 cara;\n' + shader.vertexShader).replace(
      '#include <project_vertex>',
      `#include <project_vertex>\n${aplasta}\ncara = normalMatrix * normal;`,
    );
    if (!tonos) return;
    // Dos tonos con la luz fija arriba a la izquierda de la pantalla
    shader.fragmentShader = ('varying vec3 cara;\n' + shader.fragmentShader).replace(
      '#include <color_fragment>',
      `#include <color_fragment>
float luz = dot(normalize(cara) * (gl_FrontFacing ? 1.0 : -1.0), vec3(-0.48, 0.67, 0.56));
diffuseColor.rgb *= mix(vec3(0.72, 0.7, 0.8), vec3(1.0), smoothstep(0.02, 0.14, luz));`,
    );
  };
  return material;
}

// El contorno es la misma malla un poco más grande y un poco más atrás
let tinta;
function borde() {
  if (tinta) return tinta;
  tinta = new T.MeshBasicMaterial({ color: '#1d1930', side: T.DoubleSide });
  tinta.customProgramCacheKey = () => 'borde';
  tinta.onBeforeCompile = (shader) => {
    shader.uniforms.centro = centro;
    shader.vertexShader = ('uniform float centro;\nattribute vec3 suave;\nvarying vec3 cara;\n' + shader.vertexShader).replace(
      '#include <project_vertex>',
      `#include <project_vertex>
vec2 fuera = (normalMatrix * suave).xy;
mvPosition.xy += fuera / max(length(fuera), 0.0001) * 0.032;
mvPosition.z -= 0.12;
${aplasta}
cara = normalMatrix * normal;`,
    );
    // Sin las caras casi de canto, que se llenarían enteras de tinta
    shader.fragmentShader = ('varying vec3 cara;\n' + shader.fragmentShader).replace(
      '#include <color_fragment>',
      '#include <color_fragment>\nif (gl_FrontFacing && normalize(cara).z < 0.32) discard;',
    );
  };
  return tinta;
}
// Normal media de los vértices que están en el mismo sitio, para que el contorno no se abra en las esquinas
function suaviza(geometry) {
  const { position: p, normal: n, suave } = geometry.attributes;
  if (suave) return;
  const sums = new Map(),
    keys = [];
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 2000)).join();
    keys.push(key);
    const sum = sums.get(key) || [0, 0, 0];
    sum[0] += n.getX(i);
    sum[1] += n.getY(i);
    sum[2] += n.getZ(i);
    sums.set(key, sum);
  }
  geometry.setAttribute('suave', new T.Float32BufferAttribute(keys.flatMap((k) => sums.get(k)), 3));
}
export function outline(root) {
  if (!modo.trazo) return;
  const list = [];
  root.traverse((node) => {
    if (node.isMesh && !node.userData.borde) list.push(node);
  });
  for (const node of list) {
    if (node.children.some((x) => x.userData.borde)) continue;
    suaviza(node.geometry);
    const line = new T.Mesh(node.geometry, borde());
    line.userData.borde = true;
    node.add(line);
  }
}
