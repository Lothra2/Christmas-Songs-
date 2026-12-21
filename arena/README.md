# Arcana Arena

Laser tag con realidad aumentada para celulares. Cada jugador usa la cámara trasera para ver al rival en persona. La IA detecta personas en el video, el HUD va encima de la cámara y los celulares se conectan entre sí en tiempo real. Es una web app, no hay que instalar nada.

## Cómo se juega

1. Abre `arena/` en el celular (necesita HTTPS para la cámara, GitHub Pages y Netlify ya lo dan).
2. Pon tu nombre y elige un color. Ponte algo de ese color, sirve para que la IA te distinga cuando hay 3 o más jugadores.
3. Uno toca **CREAR SALA** y le pasa el código de 4 letras a los demás. Los demás tocan **UNIRSE**.
4. El anfitrión elige bajas para ganar y tiempo, y toca **INICIAR PARTIDA**.
5. Apunta, espera el **LOCK** rojo sobre el rival y toca **FIRE**.

También hay **MODO PRÁCTICA** con drones, para probar armas sin otro celular.

## Armas

| # | Arma | Tipo | Detalle |
|---|---|---|---|
| 1 | VX-9 Pistola | Fuego | Precisa, cabeza x2 |
| 2 | Fulgor R-40 | Fuego | Automática, se dispersa si mantienes |
| 3 | Vipera S-7 | Fuego | Mira de 2.6x, 72 de daño |
| 4 | Báculo Arcano | Magia | Bola de fuego con explosión, perdona la puntería |
| 5 | Maza del Trueno | Magia | Rayo en cadena, solo funciona de cerca |
| 6 | Varita Glacial | Magia | Ráfaga rápida que congela 1 s (sin poder disparar) |

Las armas mágicas usan mana que se recarga solo. Las de fuego usan cargador.

**Recargar (botón ↻):** en las armas de fuego el cargador sale y cae, entra uno nuevo y se acciona la corredera o el cerrojo, todo animado por piezas y con su sonido. En las mágicas canalizas mana hacia el orbe durante 1.3 s. No puedes disparar mientras recargas.

**Apuntar (botón MIRA):** el arma se centra, la cámara hace zoom, se oscurecen los bordes y la dispersión baja un 65%. Cambiar de arma, recargar o morir te saca de la mira. El sniper usa mira telescópica de 2.6x.

Teclado para probar en computadora: `1-6` armas, `Espacio` disparar, `R` recargar, `Z` mira.

## Cómo funciona por dentro

- **Detección:** MediaPipe Object Detector (EfficientDet-Lite0), corre en el celular con WebGL. Archivos propios en `vendor/`, sin CDNs.
- **Impacto:** lo calcula el celular que dispara, así se siente instantáneo. Si la mira está dentro de la silueta de una persona, es impacto. Cabeza = zona alta y centrada.
- **Quién es quién:** con 2 jugadores, cualquier persona en la mira es el rival. Con 3 o más, la IA lee el color del torso y lo compara con el color que eligió cada jugador.
- **Red:** PeerJS (WebRTC), el anfitrión es el centro. Valida daño, cuenta bajas y decide quién gana. Máximo 6 jugadores.
- **Sonido:** sintetizado con WebAudio, no hay archivos de audio.
- **Giroscopio:** el arma se balancea cuando mueves el celular.
- **Arte de armas:** viewmodel en primera persona generado con IA (Higgsfield · Grok Image), con guantes y mangas tácticas. Cada arma tiene poses separadas: cadera, apuntando y recargando. Las poses de apuntar y recargar se generaron a partir de la imagen de cadera, así el arma es la misma. El motor hace la transición entre poses con movimiento, retroceso, balanceo y fogonazo. Si las imágenes no cargan, se usa la versión vectorial.

## Archivos

```
arena/
  index.html        pantallas (menú, sala, juego, fin)
  css/style.css     HUD y menús
  js/main.js        menú, sala, cámara, red
  js/game.js        motor: HUD, armas, efectos, disparo
  js/weapons.js     definición y dibujo de armas
  assets/weapons/   viewmodels IA en WebP (<arma>_hip, _ads, _rel)
  js/host.js        estado autoritativo de la partida
  js/net.js         PeerJS (y modo local de pruebas)
  js/detect.js      IA de personas + lectura de color
  js/audio.js       efectos de sonido
  vendor/           MediaPipe, modelo y PeerJS
```

## Probar sin dos celulares

Abre dos pestañas con `?local=1` (por ejemplo `arena/index.html?local=1`). Se conectan por BroadcastChannel sin internet.

## Límites conocidos

- Probado con cámara simulada y dos navegadores, no en celulares reales todavía.
- iPhone: Safari no vibra ni permite pantalla completa. El sonido y los efectos compensan.
- PeerJS usa el servidor público gratuito para el apretón de manos inicial. En redes de invitados con aislamiento de clientes puede no conectar. Misma red WiFi normal funciona bien.
- La lectura de color con 3 o más jugadores depende de la luz. Con poca luz puede fallar.
- Una persona que pase frente a la mira cuenta como rival si hay solo 2 jugadores.

## Créditos

MediaPipe Tasks Vision y EfficientDet-Lite0 (Apache 2.0, Google). PeerJS (MIT). Arte de armas generado con Higgsfield.
