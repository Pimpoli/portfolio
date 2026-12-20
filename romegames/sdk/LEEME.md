# ROME Games · Avatar y premios

## Añade el personaje

1. Copia rome_player.gd y rome_figure.gd juntos a tu proyecto. Activa el primero como Autoload con el nombre JugadorROME.
2. Indica en la entrega que el juego utiliza el avatar de ROME. El portal marca el juego con `avatar: true` y su plantilla de lanzamiento instala ROMEPlayer antes de iniciar el motor. En el editor sin portal se conserva el personaje del proyecto.
3. Usa un Node3D como punto de apoyo a los pies, orientado a +Z. Asígnale el metadato booleano ROMEAvatar o llama al método una vez que esté dentro de la escena.

```gdscript
func _ready():
    JugadorROME.aplicar.call_deferred($PuntoDelPersonaje)
```

Si el modelo tiene HumanoidRootPart, se usa la posición de esa raíz y se ocultan las piezas visuales anteriores. Usa ROMEAvatarScale y ROMEAvatarY para ajustar escala y altura. ROMEAvatarReplace permite ocultar hijos 3D del punto de apoyo. Mantén la cámara, las colisiones y el control en el juego. El SDK aplica la animación del perfil, sin sustituir la lógica de movimiento.

Los datos incluyen `rig` (6 o 15), `style` (0 Clásico, 1 ROME), `dim` (3 o 2), `motion` (0 a 3), colores, cara, emblema y las ranuras `cap`, `glasses`, `jacket` y `back`. Las mallas de Clásico viajan en `studio`. Los accesorios personalizados se identifican en `custom`. La vista plana conserva una profundidad pequeña en dirección a la cámara para ordenar las piezas.

En JavaScript consulta `window.ROMEPlayer.getAvatar()` y `window.ROMEPlayer.getWearables()`. La segunda llamada devuelve por ranura primitivas con posiciones v, normales n, colores lineales c e índices i. Recibes datos cosméticos. La cuenta se gestiona en el portal.

## Nombre y avatar en Personas

`ROMEPlayer.username` contiene el nombre público de ROME Games sin la arroba. Si el jugador es invitado o su perfil aún no tiene nombre público, el valor es una cadena vacía. Usa el nombre público para el título de la tarjeta y añade `@` al mostrar el identificador.

Para la tarjeta de Personas, reutiliza el avatar del juego si está disponible. En juegos que usan su propio personaje, el portal entrega el modelo de la cuenta en `menuAvatarJSON` y mantiene `getAvatar()` en `null`. Ambas rutas comparten los accesorios de `getWearables()`.

~~~js
const jugador = window.ROMEPlayer;
const nombre = jugador.username || 'Invitado';
const identificador = jugador.username ? `@${jugador.username}` : '';
const retrato = jugador.getAvatar() ?? JSON.parse(jugador.menuAvatarJSON || 'null');
~~~

## IDs de usuario y juego

Los números son públicos y se asignan por separado para usuarios y juegos. El nombre de un juego se puede repetir. Los IDs se mantienen cuando cambia el título. Un invitado o un jugador sin perfil publicado se representa con 0. El cliente nunca debe usar un número como autorización.

~~~gdscript
var usuario = JugadorROME.user_id
var juego = JugadorROME.game_id
if juego == 1 and usuario > 0:
    print("Partida de Press the Button")
~~~

~~~lua
local usuario = workspace:GetAttribute("ROMEUserId")
local juego = workspace:GetAttribute("ROMEGameId")
~~~

~~~js
const {userId, gameId} = window.ROMEPlayer;
const perfil = userId ? `https://pimpolidev.com/romegames/#perfil/${userId}` : null;
const ficha = `https://pimpolidev.com/romegames/#juego/${gameId}`;
~~~

El portal permite buscar una ficha enviando por POST `{"op":"info","gameId":1}` al endpoint play o un perfil público enviando `{"op":"profile","id":2}` a social. Ambas consultas aplican las restricciones de acceso del portal. El cliente del juego no recibe un token de cuenta. Las solicitudes de premios se resuelven para el usuario de la sesión sin aceptar un ID elegido por el juego.

Los valores width y height miden porcentajes. Ancho admite 80 a 120 y altura 85 a 115. Un valor ausente equivale a 100. La escala visual se aplica con los pies en el suelo y sin modificar las colisiones. Las piezas de torso y pantalón se seleccionan con jacket y pants.

Para un juego HTML propio sin la plantilla de ROME, añade el script puente.js antes de inicializar el motor y espera el evento rome:avatar. Después de dibujar dos fotogramas llama a ROMEPlayer.painted(1) si montaste un avatar o a ROMEPlayer.painted(0) si el juego no lo usa. El puente mínimo no implementa guardado en la nube. La plantilla de ROME ya trae el puente integrado.

## Entrega una pieza al lograr un objetivo

Guarda por ejemplo premios/visera.glb y premios/visera.rome.json. Modela la pieza alrededor de su anclaje, Y hacia arriba, frente +Z. Exporta GLB 2.0, una escena y un búfer, colores sólidos, hasta 512 KiB, 16 384 vértices y 16 384 triángulos. Usa piezas rígidas sin texturas, scripts, esqueletos, animaciones, extensiones o recursos externos. Coloca cada pieza dentro de ±4 unidades de su anclaje. Las ranuras se sitúan sobre la cabeza, delante del rostro, en el torso o en la espalda.

```json
{"slot":"cap","name":"Visera del equipo","policy":"game","hint":"Termina la primera ronda."}
```

En el script del objetivo usa una ruta literal. Por ejemplo, en res://ronda.gd

```gdscript
func al_terminar_ronda():
    JugadorROME.conceder("res://premios/visera.glb")
```

En JavaScript se admite `window.ROMEPlayer.awardItem("res://premios/visera.glb")`. Para el puente de Luau, crea un StringValue llamado RomeAwardRequest con Value igual a la clave del objeto, y asígnale Workspace como padre después de configurar el valor. Registra la ruta literal en el código de entrega con la misma clave.

La solicitud es asíncrona. Escucha `JugadorROME.premio_procesado(clave, estado)` o el evento de ventana `rome:award` con detail.key y detail.status. Los resultados son granted, owned, guest, denied y error. Solo granted representa una nueva adquisición. El servidor elige la cuenta y comprueba la partida, la versión y la publicación de la pieza. La política game confía en el objetivo que declara el juego en el navegador. Para retos competitivos usa server y valida el logro en un servicio autorizado, que es el único que puede conceder esa recompensa.

## Prepara la entrega del juego

Con Python 3.10 o superior, desde el directorio de tu proyecto y con el recolector del SDK disponible

```sh
python collect_items.py . ../premios-v1 ronda.gd
```

Enumera todos los scripts de objetivos después del destino. El recolector busca referencias literales a conceder o awardItem, incluyendo las que estén en comentarios. Revisa el manifiesto y elimina referencias obsoletas. Usa nombres de archivo de 1 a 48 caracteres, en minúsculas con dígitos, guiones o guion bajo, y empieza por una letra o dígito. Máximo 32 premios por versión.

Entrega la carpeta nueva junto con la versión para revisión del publicador. Excluye los originales de Blender y la carpeta de premios del paquete web. Tras la aprobación, el operador publica el manifiesto y las mallas en el servicio de ROME. La pieza se almacena una vez y cada dueño recibe su referencia en el inventario. Usa una clave nueva si cambias el modelo. Incluye en cada lanzamiento todos los premios que se puedan seguir obteniendo. Las mallas finales se descargan en el cliente para poder dibujarlas.

## Peinados y expresiones

El avatar de la web incluye el peinado `hair` (0 a 8), su color `hairColor` (0 a 11) y la expresión `face` (0 a 11). El peinado admite gorra y accesorios al mismo tiempo. El peinado anterior conserva el valor `hat = 2` y se sustituye al elegir un peinado nuevo.

Usa la versión actual de `rome_figure.gd` para que se vean las piezas incluidas. Los lotes de `costume.head` y `costume.back` se unen a las articulaciones durante la construcción. El portal genera esas mallas con los mismos parámetros del probador. Mantén `costume` y `studio` al pasar `getAvatar()` a tu renderizador. Guarda solo los campos de personalización en el perfil.
