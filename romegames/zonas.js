// Piezas hechas en Blender y las zonas que se pueden teñir.
// La zona 1 usa la clave de siempre en tints. Las demás llevan su número, como "jacket7:2".
export const zonas = {
  hair1: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Puntas', 'punta']],
  hair2: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Puntas', 'punta']],
  hair3: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Puntas', 'punta']],
  hair4: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Gomas', 'accent'], ['Puntas', 'punta']],
  hair5: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Puntas', 'punta']],
  hair6: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Gomas', 'accent'], ['Puntas', 'punta']],
  hair7: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Gomas', 'accent'], ['Puntas', 'punta']],
  hair8: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Puntas', 'punta']],
  hair9: [['Pelo', 'pelo'], ['Puntas', 'punta'], ['Rapado', 'rapado']],
  hair10: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Puntas', 'punta']],
  hair11: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Puntas', 'punta']],
  hair12: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Goma', '#e04b83'], ['Puntas', 'punta']],
  hair13: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Gorro', '#3d63c9'], ['Doblez', '#f2ead9'], ['Puntas', 'punta']],
  hair14: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Gorra', '#2f3763'], ['Visera', '#ff8a3c'], ['Puntas', 'punta']],
  hair15: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Gorro', '#f3e4cc'], ['Detalles', '#c07f4f'], ['Puntas', 'punta']],
  hair16: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Sombrero', '#5f9e86'], ['Cinta', '#fff0cf'], ['Puntas', 'punta']],
  hair17: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Visera', '#f04f86'], ['Detalles', '#ffffff'], ['Puntas', 'punta']],
  hair18: [['Pelo', 'pelo'], ['Mechas', 'mecha'], ['Boina', '#e8a93a'], ['Lazo', '#33406e'], ['Puntas', 'punta']],
  jacket1: [['Cuerpo', 'suit'], ['Mangas', 'accent'], ['Elásticos', '#f5f4ff'], ['Rayas', 'accent']],
  jacket2: [['Cuerpo', 'suit'], ['Banda', 'accent'], ['Filos', '#f5f6ff']],
  jacket3: [['Traje', 'suit'], ['Solapas', 'hondo'], ['Camisa', '#f5f6ff'], ['Corbata', 'accent']],
  jacket4: [['Cuerpo', 'suit'], ['Paneles', 'hondo'], ['Líneas', 'accent']],
  jacket5: [['Camiseta', '#17274b'], ['Planeta', '#77b8ff'], ['Anillo', '#ff8368'], ['Filos', '#42e4da'], ['Estrellas', '#fff4da']],
  jacket6: [['Camiseta', '#d53043'], ['Franjas', '#fff8f3'], ['Cuadros', '#1d2435']],
  jacket7: [['Cuerpo', '#aa8af3'], ['Mangas', '#8365d4'], ['Ribetes', '#f6f3ff']],
  jacket8: [['Chaleco', '#176462'], ['Camiseta', '#faeace'], ['Correas', '#123e45'], ['Hebillas', '#ffb44d']],
  jacket9: [['Cuerpo', '#2353ad'], ['Franja', '#ff9755'], ['Filos', '#fff8f0'], ['Estrella', '#ffcb45']],
  jacket10: [['Camiseta', '#1fb4bf'], ['Sol', '#ffcd49'], ['Espuma', '#fff3de'], ['Olas', '#257fcd']],
  jacket11: [['Abrigo', '#393353'], ['Solapas', '#241f3a'], ['Vivos', '#ffc962'], ['Cinturón', '#5b5088']],
  jacket12: [['Kimono', '#cd4771'], ['Ribetes', '#ffc3d0'], ['Obi', '#6e2347'], ['Lazo', '#ff9dbd'], ['Flores', '#fff5e2']],
  jacket13: [['Cuero', '#2b2836'], ['Llamas', '#f4502f'], ['Centro', '#ffc93f'], ['Metal', '#cfd5e2'], ['Interior', '#f3efe6']],
  jacket14: [['Cárdigan', '#f6a9bb'], ['Blusa', '#fffaf0'], ['Fresas', '#e5344c'], ['Hojas', '#4cab5d'], ['Ribetes', '#e27f9a']],
  jacket15: [['Peto', '#325883'], ['Camiseta', '#fff5e2'], ['Rayas', '#e5564a'], ['Costuras', '#f6c980'], ['Hebillas', '#e0a765']],
  jacket16: [['Plumas', '#ffc53d'], ['Canesú', '#2d3358'], ['Forro', '#ff7d5c'], ['Cremallera', '#eef1f8'], ['Parche', '#54c6e8']],
  jacket17: [['Chaqueta', '#fbf4e6'], ['Delantal', '#24604a'], ['Vivos', '#d8402e'], ['Botones', '#ddae4c'], ['Costuras', '#f3dfae']],
  pants1: [['Tela', '#325883'], ['Costuras', '#f6c980'], ['Vueltas', '#7fa6cb'], ['Botones', '#e0a765']],
  pants2: [['Tela', '#596156'], ['Bolsillos', '#7e8774'], ['Cintas', '#303f3a'], ['Hebillas', '#d9b161']],
  pants3: [['Tela', '#243a66'], ['Franja', '#ff9449'], ['Filos', '#fff5e2']],
  pants4: [['Tela', '#5366a0'], ['Flores', '#ff9ac1'], ['Costuras', '#efd189'], ['Bajos', '#a9c0e4']],
  pants5: [['Falda', '#c93650'], ['Cuadros', '#2b3058'], ['Líneas', '#f8e2ad'], ['Medias', '#2c2b3f'], ['Calentadores', '#f5efe4']],
  pants6: [['Cuero', '#2b2836'], ['Rodilleras', '#474357'], ['Correas', '#8a3d2c'], ['Metal', '#cfd5e2']],
  pants7: [['Pantalón', '#4a5056'], ['Cuadros', '#f3e7cb'], ['Cinturilla', '#24604a'], ['Vuelta', '#d8402e']],
  hat1: [['Corona', 'accent'], ['Filos', '#ffd166'], ['Gemas', 'suit'], ['Perlas', '#fff6e4'], ['Forro', '#47306e']],
  hat2: [['Pelo', 'accent'], ['Mechas', 'mecha'], ['Puntas', 'punta']],
  back1: [['Cuerpo', '#2b2b45'], ['Paneles', 'accent'], ['Metal', '#c9d3e6'], ['Llama', '#ff8a3c'], ['Centro', '#ffe27a']],
  back2: [['Plumas', '#ffffff'], ['Medias', 'accent'], ['Puntas', 'accent'], ['Broche', '#ffd36b']],
  back3: [['Mochila', 'accent'], ['Bolsillos', 'hondo'], ['Correas', '#2b2b45'], ['Cierres', '#ffd36b'], ['Detalles', '#ffffff']],
  back4: [['Cristales', '#5c93f5'], ['Facetas', '#9bd0ff'], ['Puntas', '#b8fff6'], ['Roca', '#4b4a66'], ['Vetas', '#6ff0ff']],
  back5: [['Caja', '#1f8a5f'], ['Tapa', '#2fb27c'], ['Lazo', '#e3344f'], ['Adornos', '#fff1c9'], ['Correas', '#a62340'], ['Broches', '#ffc64b']],
  back8: [['Tabla', '#2f74d6'], ['Dibujo', '#ffc64b'], ['Canto', '#f0c692'], ['Ruedas', '#ff7043'], ['Ejes', '#cdd6e6'], ['Correas', '#2a2540']],
  back6: [['Rayas', '#d8283f'], ['Caramelo', '#fff6ee'], ['Lazo', '#2f8f57'], ['Cascabel', '#ffc64b']],
  back7: [['Alas', '#ff782f'], ['Alas bajas', '#ffb04a'], ['Bordes', '#2c1a2e'], ['Puntos', '#fff6e4'], ['Broche', '#ffc64b']],
  back9: [['Empuñadura', '#bd284a'], ['Hoja', '#aeb9cf'], ['Guarda', '#ffc64b'], ['Adornos', '#fff6e4'], ['Filo', '#eef4ff']],
  back10: [['Hoja', '#c6ced1'], ['Mango', '#c98a4b'], ['Remates', '#ddae4c'], ['Carne', '#8f4a2c'], ['Queso', '#ffc02e']],
  cap1: [['Copa', 'suit'], ['Visera', 'accent'], ['Costuras', '#f5f4ff'], ['Emblema', '#f6f6ff']],
  cap2: [['Orejas', 'suit'], ['Interior', 'accent'], ['Pinceles', '#2b2440'], ['Pelusa', '#fff4e6']],
  cap3: [['Diadema', 'accent'], ['Copas', '#262340'], ['Almohadillas', '#443d70'], ['Luz', '#eafffb'], ['Metal', '#cfd5e2']],
  cap5: [['Casco', '#f43c53'], ['Base', '#232741'], ['Botón', '#ff4a5c'], ['Franjas', '#ffd23f'], ['Brillo', '#ffffff']],
  cap6: [['Gorro', 'suit'], ['Pelaje', 'accent'], ['Adornos', '#fff1d0']],
  cap7: [['Gorro', '#e82746'], ['Borde', '#fff7ec'], ['Pompón', '#fff7ec'], ['Hojas', '#17855c'], ['Bayas', '#e82746']],
  cap4: [['Aro', '#37cfc6'], ['Luz', '#e9fffb'], ['Órbita', '#ffc64b'], ['Planeta', '#ff7da6'], ['Lunas', '#fff1c9']],
  cap8: [['Astas', '#a5683f'], ['Orejas', '#c98a58'], ['Interior', '#ffc9b0'], ['Diadema', '#c42c46'], ['Acebo', '#2f9a5f'], ['Cascabeles', '#ffc64b']],
  cap9: [['Gorro', '#15784f'], ['Rayas', '#45cf8d'], ['Vuelta', '#e82746'], ['Cascabeles', '#ffc64b']],
  cap10: [['Gorro', '#3862c8'], ['Doblez', '#233d93'], ['Dibujo', '#94e7ff'], ['Copos', '#fff7ec'], ['Pompón', '#fff7ec']],
  cap11: [['Coral', '#f79850'], ['Oro', '#ffc64b'], ['Perlas', '#fff6e4'], ['Gemas', '#56edd1'], ['Conchas', '#ffb3a4']],
  cap12: [['Boina', '#cd315a'], ['Cinta', '#4c1b34'], ['Insignia', '#ffc64b'], ['Estrella', '#fff6e4']],
  cap14: [['Alas', '#eb4f92'], ['Manchas', '#ffd6e6'], ['Bordes', '#35204f'], ['Diadema', '#8a5ad6'], ['Muelles', '#ffc64b']],
  cap13: [['Sombrero', '#49306f'], ['Cinta', '#221638'], ['Oro', '#ffc64b'], ['Estrellas', '#fff6e4']],
  cap15: [['Tela', '#fbf4e6'], ['Banda', '#24604a'], ['Filos', '#ddae4c'], ['Pan', '#e59a45'], ['Carne', '#8f4a2c']],
  glasses1: [['Montura', '#201c37'], ['Patillas', 'hondo'], ['Detalles', '#f2b84b'], ['Brillo', '#d9f1ff']],
  glasses2: [['Montura', '#201c37'], ['Cristal', 'accent'], ['Patillas', 'hondo'], ['Brillo', '#f4fbff']],
  glasses3: [['Montura', '#201c37'], ['Cristal', '#403a78'], ['Patillas', 'hondo'], ['Brillo', '#f4f3ff']],
  glasses4: [['Montura', '#ffc13d'], ['Cristal', '#ff4f78'], ['Patillas', '#e82746'], ['Brillo', '#fff3f6']],
  glasses5: [['Montura', '#f79c38'], ['Cristal', '#2a93d6'], ['Correa', '#7b4a2e'], ['Goma', '#3a2a33'], ['Brillo', '#eefaff']],
  glasses6: [['Montura', '#dc2b68'], ['Cristal', '#472a6e'], ['Patillas', 'hondo'], ['Destellos', '#ffe9c4']],
  glasses7: [['Engranaje', '#f8b651'], ['Cadena', 'hondo'], ['Gema', '#56edd1'], ['Brillo', '#dffaff']],
  hat3: [['Cristal', 'accent'], ['Madera', '#7a4d33'], ['Oro', '#ffc64b'], ['Cuero', '#4a2b45'], ['Brillo', '#f2ffff']],
  shoulder1: [['Pelaje', '#f99958'], ['Rayas', '#c9612c'], ['Pancita', '#fff1dc'], ['Orejas', '#fa8883'], ['Collar', '#2fb7c4'], ['Cascabel', '#ffc64b']],
  shoulder2: [['Carcasa', '#ffb42e'], ['Franjas', '#2a2540'], ['Alas', '#bfe4ff'], ['Luces', '#61f7d8'], ['Metal', '#cdd6e6']],
  shoulder3: [['Escamas', '#24b898'], ['Barriga', '#ffe095'], ['Cuernos', '#f2b544'], ['Alas', '#8ce6cf'], ['Púas', '#127a72']],
  shoulder8: [['Pelaje', '#e9b872'], ['Manchas', '#8a5a3a'], ['Pancita', '#fff4e2'], ['Pañuelo', '#3f8fe0'], ['Lunares', '#ffffff'], ['Hueso', '#fff8ea']],
  shoulder4: [['Cuerpo', '#ffb3c7'], ['Branquias', '#f0588a'], ['Barriga', '#fff1ea']],
  shoulder5: [['Cuerpo', '#7ccb5a'], ['Hoja', '#3fa36b'], ['Barriga', '#f4f6cf']],
  shoulder6: [['Sábana', '#f4f1ff'], ['Farol', '#4a4468'], ['Luz', '#ffe07a']],
  shoulder7: [['Cactus', '#4fb06d'], ['Maceta', '#e07a4f'], ['Flor', '#ff7fb0'], ['Detalles', '#fff3d8']],
  front1: [['Cámara', '#fff3dd'], ['Base', '#f0a043'], ['Objetivo', '#2b2942'], ['Correa', '#3aa6a0'], ['Botón', '#f0475c'], ['Detalles', '#c9d3e6']],
  front2: [['Fresa', '#ff4467'], ['Hojas', '#54b161'], ['Semillas', '#ffe9b0'], ['Correa', '#2c695a'], ['Flor', '#fff6ee'], ['Herrajes', '#ffc64b']],
  front3: [['Pelaje', '#a9825f'], ['Cara', '#f5e4c8'], ['Antifaz', '#6a4735'], ['Garras', '#fff3dc']],
  waist1: [['Bolso', '#fb8336'], ['Gajos', '#ffb648'], ['Ribete', '#fff1dc'], ['Correa', '#8a4a2c'], ['Hebilla', '#ffc64b'], ['Hoja', '#4fae5c']],
  waist2: [['Correa', '#8b4a38'], ['Hebilla', '#ffc64b'], ['Gema', '#4fe3c1'], ['Poción redonda', '#b45fe6'], ['Poción cónica', '#22c8cf'], ['Tapones', '#d39a5e']],
  waist3: [['Cola', '#e8813c'], ['Punta', '#fff3e2']],
  neck1: [['Bufanda', '#cd3644'], ['Rayas', '#fff4e6'], ['Flecos', '#fff4e6']],
  neck2: [['Oro', '#feb345'], ['Perlas', '#fff4e6'], ['Gema', '#04c5c9'], ['Rayos', '#ff8b3d']],
  neck3: [['Tapas', '#46bbcc'], ['Diadema', '#2a2740'], ['Almohadillas', '#4f4878'], ['Aros', '#fff4e6'], ['Cable', '#ff8a5c']],
  neck4: [['Lazo', '#ff7d9c'], ['Collar', '#e0476f'], ['Cascabel', '#ffc64b'], ['Ribete', '#ffd9e2']],
  neck5: [['Pañuelo', '#d8402e'], ['Lunares', '#f9efd8'], ['Ribete', '#f9efd8']],
};
// Pelos que ya traen gorro, con el peinado que queda al ponerse otro
export const conGorro = { 13: 1, 14: 1, 15: 3, 16: 10, 17: 12, 18: 8 };
export const zoneKey = (sku, n) => (n > 1 ? sku + ':' + n : sku);

export function claro(hex, n) {
  const c = hex.slice(1).match(/../g).map((x) => parseInt(x, 16));
  return '#' + c.map((x) => Math.round(x + (255 - x) * n).toString(16).padStart(2, '0')).join('');
}
export const oscuro = (hex, n) => '#' + hex.slice(1).match(/../g).map((x) => Math.round(parseInt(x, 16) * (1 - n)).toString(16).padStart(2, '0')).join('');
// v ya resuelto: accent, suit y legs son colores. pelo es el tinte general
export function zoneColors(v, sku, pelo) {
  const out = {};
  const primera = zonas[sku]?.[0][0];
  for (const [i, [name, base]] of (zonas[sku] || []).entries())
    out[name] =
      v.tints?.[zoneKey(sku, i + 1)] ||
      (base === 'pelo' ? pelo : base === 'mecha' ? claro(out.Pelo, 0.15) : base === 'punta' ? claro(out.Pelo, 0.26) : base === 'rapado' ? oscuro(out.Pelo, 0.35) : base === 'hondo' ? oscuro(out[primera], 0.3) : v[base] || base);
  return out;
}
// Al elegir otro tinte general se sueltan los colores del pelo, pero no los del gorro o la goma
export function sinTinte(tints) {
  const out = { ...tints };
  for (const key of Object.keys(out)) {
    const [sku, n = 1] = key.split(':');
    if (sku.startsWith('hair') && ['pelo', 'mecha', 'punta', 'rapado', undefined].includes(zonas[sku]?.[n - 1]?.[1])) delete out[key];
  }
  return out;
}
// Pasa a un look los colores que otro tenía en la misma pieza
export function pasaColores(look, de, sku) {
  const suyos = Object.entries(de.tints || {}).filter(([key]) => key.split(':')[0] === sku);
  return suyos.length ? { ...look, tints: { ...look.tints, ...Object.fromEntries(suyos) } } : look;
}
// Lo que lleva puesto y sale de un archivo de piezas/
export function wornPieces(v) {
  const list = Object.keys(v)
    .filter((k) => typeof v[k] === 'number' && !v.custom?.[k])
    .map((k) => k + v[k]);
  // La cara Sombra lleva el visor puesto
  if (v.face === 3 && !v.glasses && !v.custom?.glasses) list.push('glasses2');
  return [...list, ...(v.extraWear || [])].filter((sku) => Object.hasOwn(zonas, sku));
}
