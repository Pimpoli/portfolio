// La pagina vive en dos sitios con los mismos archivos: pimpolidev.com y romevox.com
const nueva = location.origin === 'https://romevox.com';
export const Api = 'https://api.romevox.com/romegames-api/';
// Los juegos de pimpolidev.com se quedan donde estaban: el navegador guarda las partidas por direccion
export const Juegos = nueva ? '.romevox.com' : '.140-82-29-142.sslip.io';
export const Vuelta = nueva ? 'https://romevox.com/discord/' : 'https://pimpolidev.com/romegames/discord/';
