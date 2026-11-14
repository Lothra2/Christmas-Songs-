# 🎄 Rocola Navideña

Rocola de villancicos para jugar en familia. Todo corre en el navegador, sin dependencias ni archivos de audio: la música se sintetiza en vivo con Web Audio.

**Demo:** https://lothra2.github.io/Christmas-Songs-/

## Qué trae

- **16 canciones** con arreglo completo (intro, vueltas con más energía, cambio de tono y final)
- **Nuevas:** Santa Claus Is Coming to Town, Rudolph the Red-Nosed Reindeer y Santa Tell Me (coro)
- **3 estilos de sonido:** 16-BIT retro, 32-BIT arcade y 64-BIT orquesta
- **Juego de ritmo** con 3 niveles, récords por canción y estrellas guardadas
- **Piano con notas que caen** sobre las teclas, en 3 modos:
  - 👀 **Mira:** las teclas se iluminan mientras suena la canción, para ver cómo se toca
  - 🐢 **Aprende:** la canción espera a que toques la tecla que brilla
  - 🏆 **Reto:** tipo guitar hero, tocas la melodía a tiempo con puntos, combos y récords
- **Filtros:** Todas, Santa, Villancicos y Favoritas ❤️
- **Cuenta regresiva** a Navidad
- **Instalable y offline:** en el teléfono, "Agregar a pantalla de inicio"
- **Modo liviano automático** para tablets y teléfonos sencillos: si detecta que va lento, baja efectos y resolución. También se puede elegir a mano en "Fluidez"
- Controles desde la pantalla de bloqueo y audífonos, y suena en iPhone aunque esté en silencio

## Atajos

| Tecla | Acción |
|---|---|
| Espacio | Play / Pausa |
| ← → | Canción anterior / siguiente |
| D F J K | Carriles del juego |
| Z X C V B N M · Q W E R T Y U I | Piano |

## Agregar una canción

Cada canción es una entrada en `SONGS` dentro de `index.html`. La melodía va como texto `NOTA:tiempos` separado por espacios, por ejemplo `G4:1 E4:.5 R:.5` (R = silencio). `key` es la tónica (0 = Do, 7 = Sol), `bar` los tiempos por compás y `pickup` los tiempos de anacrusa.

## Archivos

- `index.html`: toda la app
- `sw.js` y `manifest.webmanifest`: modo offline e instalación
- `icon.svg`, `icon-192.png`, `icon-512.png`: íconos
