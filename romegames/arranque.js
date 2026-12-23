// Los textos en ingles se cargan antes que el portal, y solo si hacen falta
import { idioma, usar, usarApi } from './idioma.js?v=1';

async function abrir() {
  const portal = () => import('./app.js?v=85');
  if (idioma !== 'en') return portal();
  const [api, ...listas] = await Promise.all([
    import('./en-api.js?v=4'),
    import('./en-portal.js?v=3'),
    import('./en-cuenta.js?v=3'),
    import('./en-tienda.js?v=3'),
    import('./en-comunidades.js?v=4'),
    import('./en-social.js?v=2'),
    import('./en-crear.js?v=1'),
    import('./en-admin.js?v=4'),
    import('./en-juegos.js?v=2'),
  ]);
  usarApi(api.default);
  usar(...listas.map((m) => m.default));
  return portal();
}
window.abrirPortal = () => abrir().catch((error) => {
  document.querySelector('script[type="module"]')?.dispatchEvent(new Event('error'));
  throw error;
});
// Si toca irse a la otra direccion, no se abre aqui
if (!window.mudando) window.abrirPortal();
