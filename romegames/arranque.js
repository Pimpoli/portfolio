// Los textos en ingles se cargan antes que el portal, y solo si hacen falta
import { idioma, usar, usarApi } from './idioma.js?v=1';

async function abrir() {
  const portal = () => import('./app.js?v=80');
  if (idioma !== 'en') return portal();
  const [api, ...listas] = await Promise.all([
    import('./en-api.js?v=1'),
    import('./en-portal.js?v=1'),
    import('./en-cuenta.js?v=1'),
    import('./en-tienda.js?v=1'),
    import('./en-comunidades.js?v=1'),
    import('./en-social.js?v=1'),
    import('./en-crear.js?v=1'),
    import('./en-admin.js?v=1'),
    import('./en-juegos.js?v=1'),
  ]);
  usarApi(api.default);
  usar(...listas.map((m) => m.default));
  return portal();
}
abrir().catch((error) => {
  document.querySelector('script[type="module"]')?.dispatchEvent(new Event('error'));
  throw error;
});
