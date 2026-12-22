# Arcana Arena

Laser tag con realidad aumentada para celulares. Cada jugador usa la cámara trasera para ver al rival en persona. La IA detecta personas en el video, el HUD va encima de la cámara y los celulares se conectan entre sí en tiempo real. Es una web app, no hay que instalar nada.

## Cómo se juega

1. Abre `arena/` en el celular (necesita HTTPS para la cámara, GitHub Pages y Netlify ya lo dan).
2. Pon tu nombre y elige un color. Ponte algo de ese color, sirve para que la IA te distinga cuando hay 3 o más jugadores.
3. Uno toca **CREAR SALA** y le pasa el código de 4 letras a los demás. Los demás tocan **UNIRSE**.
4. El anfitrión elige modo, bajas y tiempo, y toca **INICIAR PARTIDA**.
5. Apunta, espera el **LOCK** rojo sobre el rival y toca **FIRE**.
6. Al terminar, **REVANCHA** los regresa a la misma sala sin crear código nuevo.

También hay **ZOMBIS SOLO** y **MODO PRÁCTICA** con drones, para jugar sin otro celular.

## Modos

| Modo | Mín. | Cómo se gana |
|---|---|---|
| Todos contra todos | 2 | Primero en llegar a las bajas, o el que más tenga al acabar el tiempo |
| Equipos | 2 | Equipo A contra B. Sin fuego amigo, se suman las bajas del equipo |
| Infección | 2 | Uno empieza como zombi (150 de vida). A quien elimina lo convierte. Ganan los zombis si convierten a todos, los humanos si aguantan el tiempo |
| Último en pie | 2 | 3 vidas cada uno. Al perderlas quedas fuera |
| Captura la bandera | 2 | Escanea el QR de la bandera rival, llévala hasta el QR de tu bandera. 3 capturas gana. Si te eliminan cargándola, la bandera vuelve |
| Zombis cooperativo | 1 | Todos en el mismo equipo contra oleadas. El radar marca de dónde vienen. Si tu compañero cae, apúntale 2 s para revivirlo. Si caen todos se gasta una vida extra del equipo |

**Zombis:** tres tipos. Caminante, corredor (rápido y frágil) y bruto (mucha vida, pega duro). Los caminantes tienen 3 personajes distintos para que no sean clones.

Cómo se dibujan (`js/zombies.js`):
- Cada personaje tiene 2 cuadros de caminata y una pose de ataque. El paso se funde de un cuadro al otro y el cuerpo se pinta por franjas que se mecen, así se mueve de forma continua.
- A menos de 2 m cambian a la pose de ataque y se te tiran encima.
- Toman la luz del cuarto: se oscurecen y se tiñen según lo que ve la cámara, y se velan con la distancia.
- Salen del piso con polvo, se sacuden con cada tiro, caen al morir y salpican sangre en la pantalla cuando te alcanzan.
- Gruñen con sonido estéreo desde el lado donde están. Con audífonos sabes de dónde vienen. El bruto se oye pisar. Las voces son grabaciones reales, no sintetizador.
- Al morir revientan: el cuerpo se parte en pedazos que salen volando, rebotan y quedan en el piso sobre un charco chico, con trozos de carne y hueso, salpicones cortos y chorros de sangre que salen en arco, más un reventón húmedo en el audio. Si estaba cerca, tiembla la cámara. El tiro a la cabeza le vuela la parte de arriba y las piernas se desploman.
- Si el celular no aguanta el dibujo completo, pasa solo a un modo liviano sin luz ni franjas. Están anclados al mundo con el giroscopio, así que tienes que girar para encontrarlos. Cada oleada trae más. Cada 3 oleadas el equipo gana una vida extra (máximo 3).

**Base para revivir (opción de la sala):** al morir tienes que ir físicamente al QR de tu base para volver.

## Modo Kids · Caza Globos

Galería de tiro para niños, aparte del juego de grandes. Botón **MODO KIDS** en el menú. Un solo celular, sin sala ni IA.

- Los globos suben flotando por el cuarto. Giras con el celular para ponerles la mira y tocas cualquier parte de la pantalla para lanzar burbujas.
- Sin daño, sin vidas y sin cronómetro. Burbujas infinitas y ayuda para apuntar.
- Cada ronda trae globos normales (1 punto), globos chiquitos (2), una estrella dorada que cruza volando (5) y una piñata al final que aguanta 3 burbujas (10).
- Al cerrar la ronda da de 1 a 3 estrellas. Siempre da al menos una.
- Dos niveles: **FÁCIL** (4 rondas, globos grandes y lentos, de uno en uno) y **RÁPIDO** (5 rondas, más veloces y de a dos). Guarda el récord de cada nivel en el celular.
- Si un globo queda fuera de la pantalla, una flecha del color del globo te dice hacia dónde girar.
- **Arsenal de 4 armas**, se cambian con la barra de íconos y se recuerda la última que usaste:
  - **Lanzaburbujas:** el clásico, burbujas de una en una.
  - **Varita Estelar:** lanza estrellas con destello y chispas.
  - **Lanzacorazones:** dispara corazones en ráfaga mientras dejas el dedo en la pantalla.
  - **Cañón Arcoíris:** tiro lento y potente que revienta todos los globos cerca de la mira.
- **Radar:** círculo arriba a la derecha. El centro es tu mira y cada punto es un globo, del color del globo. Gira hacia el punto para encontrarlo.
- **Botón MIRA:** el arma sube al centro con su propia pose de apuntar, la cámara hace zoom y se oscurecen los bordes.
- Las armas tienen peso: se quedan atrás cuando giras y te alcanzan, patean con rebote al disparar, sueltan un destello en la boca y cada una tiene su mira, su proyectil y su sonido.
- Sin sensor de movimiento se puede jugar arrastrando el dedo para mirar.

Es un juego original del género de galería de tiro. No copia personajes ni arte de ningún juego existente.

## Granada aturdidora

Botón de granada (o tecla `G`). Tienes 2 y se recargan cada 25 s. Le cae a quien tengas en la mira, o a los zombis cerca de la mira.

Al rival le suena una alarma y tiene 1.6 s para esquivarla:
- Girar más de 100°, o
- Apuntar el celular al piso, o
- Tapar la cámara con la mano.

Si no la esquiva, pantalla blanca, cámara borrosa y pitido en los oídos por unos 4 s. A los zombis los aturde 3.5 s.

## Kill cam y mejores momentos

Cada baja toma una foto de tu pantalla con el arma y la mira. A la víctima le llega como **KILL CAM** con quién la eliminó. En zombis se guardan los tiros a la cabeza, los brutos y cada 5 bajas. Al final aparece la galería y **COMPARTIR MEJORES MOMENTOS** arma un collage para mandarlo por WhatsApp (o lo descarga en computadora).

## Estaciones QR

En la sala o el menú toca **IMPRIMIR ESTACIONES QR**. Abre `stations.html`, una página normal que puedes mandar por link a una computadora con impresora. Trae:
- **Botiquín:** vida al máximo, cada 30 s.
- **Munición:** cargadores y granadas llenos, cada 15 s.
- **Base A, Base B y Base:** para revivir cuando está activada la opción de base.
- **Bandera A y Bandera B:** para captura la bandera.

Pégalas en distintos cuartos. Para usarlas, apunta la cámara al QR durante la partida, se lee solo.

## Armas

| # | Arma | Tipo | Detalle |
|---|---|---|---|
| 1 | VX-9 Pistola | Fuego | Precisa, cabeza x2 |
| 2 | Fulgor R-40 | Fuego | Automática, se dispersa si mantienes |
| 3 | Vipera S-7 | Francotirador | 75 de daño, cabeza x2. Cerrojo entre tiros, 5 balas, recarga lenta de 3.6 s. Zoom de 2.5x, 4x y 8x |
| 4 | Báculo Arcano | Magia | Bola de fuego con explosión, perdona la puntería |
| 5 | Maza del Trueno | Magia | Rayo en cadena, solo funciona de cerca |
| 6 | Varita Glacial | Magia | Ráfaga rápida que congela 1 s (sin poder disparar) |

Las armas mágicas usan mana que se recarga solo. Las de fuego usan cargador.

**Recargar (botón ↻):** en las armas de fuego el cargador sale y cae, entra uno nuevo y se acciona la corredera o el cerrojo, todo animado por piezas y con su sonido. En las mágicas canalizas mana hacia el orbe durante 1.3 s. No puedes disparar mientras recargas.

**Apuntar (botón MIRA):** el arma se centra, la cámara hace zoom, se oscurecen los bordes y la dispersión baja un 65%. Cambiar de arma, recargar o morir te saca de la mira. El francotirador usa mira telescópica con retícula mil-dot. Toca el botón de zoom o pellizca la pantalla para cambiar entre 2.5x, 4x y 8x. En Android con Chrome usa el zoom óptico de la cámara si el celular lo tiene (sale **ÓPTICO** en la mira), si no hace zoom digital. La mira se mueve con el pulso, quédate quieto para estabilizarla.

Teclado para probar en computadora: `1-6` armas, `Espacio` disparar, `R` recargar, `Z` mira, `X` zoom, `G` granada, flechas para girar.

**Retroceso:** cada disparo le da un golpe seco al arma, que vuelve con rebote, y levanta la mira. La pistola sube poco, el rifle en ráfaga se va trepando y el francotirador patea fuerte. La mira vuelve sola en medio segundo, o la bajas tú. Apuntando con la mira el retroceso es menor.

## Cómo funciona por dentro

- **Detección:** MediaPipe Object Detector (EfficientDet-Lite0), corre en el celular con WebGL. Archivos propios en `vendor/`, sin CDNs.
- **Impacto:** lo calcula el celular que dispara, así se siente instantáneo. Si la mira está dentro de la silueta de una persona, es impacto. Cabeza = zona alta y centrada.
- **Quién es quién:** con 2 jugadores, cualquier persona en la mira es el rival. Con 3 o más, la IA lee el color del torso y lo compara con el color que eligió cada jugador.
- **Red:** PeerJS (WebRTC), el anfitrión es el centro. Valida daño, cuenta bajas y decide quién gana. Máximo 6 jugadores. PeerJS en modo JSON rechaza mensajes de más de 16 KB, así que `net.js` parte los mensajes grandes (la foto de la kill cam) en trozos y los rearma al llegar.
- **Sonido:** armas, magia y avisos sintetizados con WebAudio. Zombis y gore usan grabaciones reales en un solo archivo (`assets/sfx/zombies.mp3`, 270 KB): gemidos, gruñidos, gritos de ataque, muertes, impactos en carne y reventones. Suenan con paneo estéreo y tono variable para que no se repitan. Si el archivo no carga, vuelve al sintetizador.
- **Giroscopio:** `orient.js` lee la orientación del celular (con permiso en iPhone). Ancla drones y zombis al mundo, mueve el radar y detecta cuando esquivas una granada. El arma se balancea cuando mueves el celular.
- **Arte de armas:** viewmodel en primera persona generado con IA (Higgsfield · Grok Image), con guantes y mangas tácticas. Cada arma tiene poses separadas: cadera, apuntando y recargando. Las poses de apuntar y recargar se generaron a partir de la imagen de cadera, así el arma es la misma. El motor hace la transición entre poses con movimiento, retroceso, balanceo y fogonazo. Si las imágenes no cargan, se usa la versión vectorial.

## Archivos

```
arena/
  index.html        pantallas (menú, sala, juego, fin)
  stations.html     hoja imprimible de estaciones QR
  css/style.css     HUD y menús
  js/main.js        menú, sala, cámara, red
  js/game.js        motor: HUD, armas, efectos, disparo
  js/weapons.js     definición y dibujo de armas
  assets/weapons/   viewmodels IA en WebP (<arma>_hip, _ads, _rel)
  js/host.js        estado autoritativo: modos, oleadas de zombis, estaciones, granadas
  js/zombies.js     zombis en AR, animación, radar
  js/killcam.js     fotos de bajas, collage y compartir
  js/qr.js          lector QR y hoja imprimible de estaciones
  js/orient.js      orientación del celular
  assets/zombies/   arte IA de zombis (<personaje>_0, _1 y _atk)
  js/kids.js        modo kids (Caza Globos), juego aparte
  assets/kids/      armas del modo kids (<arma>_hip y <arma>_ads)
  assets/gore/      texturas de sangre y pedazos (reventón, charco, trozos, salpicaduras de pantalla)
  assets/sfx/       grabaciones de zombis y gore en un solo archivo
  js/net.js         PeerJS (y modo local de pruebas)
  js/detect.js      IA de personas + lectura de color
  js/audio.js       efectos de sonido
  vendor/           MediaPipe, modelo, PeerJS, jsQR y qrcode-generator
```

## Probar sin dos celulares

Abre dos pestañas con `?local=1` (por ejemplo `arena/index.html?local=1`). Se conectan por BroadcastChannel sin internet.

## Límites conocidos

- Probado con cámara simulada y dos navegadores, tanto en modo local como con PeerJS real (WebRTC). Los modos nuevos todavía no se han probado en celulares reales.
- iPhone: Safari no vibra ni permite pantalla completa. El sonido y los efectos compensan.
- PeerJS usa el servidor público gratuito para el apretón de manos inicial. En redes de invitados con aislamiento de clientes puede no conectar. Misma red WiFi normal funciona bien.
- La lectura de color con 3 o más jugadores depende de la luz. Con poca luz puede fallar.
- Una persona que pase frente a la mira cuenta como rival si hay solo 2 jugadores.
- Zombis: cada jugador ve los zombis que lo persiguen a él. No hay un mapa compartido de la casa, así que no van a ver el mismo zombi en el mismo punto.
- La granada se lanza con botón, no con gesto de lanzar.
- Zoom óptico solo en Android con Chrome y cámaras que lo expongan. iPhone usa zoom digital.
- El QR se lee mejor con buena luz y a menos de 1 m.

## Créditos

MediaPipe Tasks Vision y EfficientDet-Lite0 (Apache 2.0, Google). PeerJS (MIT). jsQR (Apache 2.0, Cosmo Wolfe). qrcode-generator (MIT, Kazuhiko Arase). Arte de armas, zombis, granada y texturas de sangre generado con Higgsfield.

Sonidos de zombis y gore: grabaciones CC0 (dominio público) de OpenGameArt.org, recortadas y normalizadas. Paquetes usados: Zombies Sound Pack, Zombie Moans 01 de EmoPreben, Zombie / Skeleton / Monster Voice Effects, Squish Sounds Effects y 2 wooden squish splatter sequences de Independent.nu.
