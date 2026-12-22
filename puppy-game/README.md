# Patitas Felices

A 3D puppy game for iPad and phones. Plain scripts, no build step: serve this folder and open `index.html`.

| File | What it does |
|---|---|
| `game.js` | Rooms, camera, HUD, care tools (soap, shower, towel, brush), living ambience, screens, main loop |
| `life.js` | Coins, story chapters, daily missions and present, boutique, character maker |
| `homegames.js` | Cups, catch, copy the dog, hide and seek, and the Crazy Kitchen with its 12 recipes |
| `adventures.js` | Race, tug of war, star rain, Paw Cup battles, friend codes |
| `intro.js`, `story.js` | Opening story, every line the narrator says, missions |
| `dog.js`, `dogmesh.js` | The dog: skeleton, fur, faces, actions, reactions |
| `fx.js` | Water, foam, bubbles, steam, crumbs, puddles, drops on the glass |
| `sets.js`, `worlds.js`, `light/` | The 3D rooms and their baked light |
| `flora.js` | Living grass and leaves: grown from the simple blades of each set, moved by wind, parted by the dog |
| `accessories.js`, `icons.js`, `food.js` | Models for clothes, icons and food |
| `avatar.js` | The player: sculpted face, hair and body, twelve costumes, outfit colour and hood |
| `ui.js`, `uisheet.js`, `art/ui.webp` | Interface helpers and the baked picture sheet |
| `sounds.js`, `snd/` | Sound engine, effects, music and narration (es, en) |

## Tools
- `node tools/sheet.js path/to/three.min.js` draws `art/ui.webp` again after a change to an icon, food, accessory or character.
- `python3 tools/sound.py <folder with the CC0 sounds>` makes the music, the dog's voice and the effects.
- `python3 tools/voice.py [keys]` records narrator lines from `story.js`.

## Credits
Some effects start from CC0 recordings (public domain). Music, ambience and dog voices are synthesised by `tools/sound.py`. Narration is synthetic speech. 3D uses three.js r128 (MIT).
Progress is saved in the browser of each device.
