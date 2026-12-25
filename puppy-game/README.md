# Patitas Felices

A 3D puppy game for iPad and phones. Plain scripts, no build step: serve this folder and open `index.html`.

| File | What it does |
|---|---|
| `game.js` | Rooms, camera, HUD, care tools (soap, shower, towel, brush), living ambience, screens, main loop. A dish, a toy or a tool can be tapped or pulled out of the tray with the finger, and a helping hand shows how. When nobody plays, the dog comes for a kiss or taps its empty bowl. The camera measures the bars and the tray, so the face stays in sight on any screen and with any size of dog. |
| `life.js` | Coins, story chapters, daily missions and present, boutique, character maker |
| `toys.js` | The ball and the frisbee: flick to throw, bounces and rolling, where the dog can catch them, and which part of the dog is under a finger |
| `wild.js` | Butterflies, a dragonfly, fireflies, a robin in December and a crab at the beach. The dog follows them with its eyes, stalks them and lets them rest on its nose. A tap adds them to the album. Also the buried treasures that the dog digs out. |
| `treat.js` | A biscuit that the finger carries in 3D. The dog follows it and answers each movement with a trick: over the head it sits, higher up it stands, on the floor it lies down, still in front of the face it gives the paw, around the head it turns, tossed it jumps. A card with six tricks, a hand that shows each one, and a dog that eats it alone when nobody plays. |
| `homegames.js` | Cups, catch, copy the dog, hide and seek, and the Crazy Kitchen with its 12 recipes |
| `adventures.js` | Race, tug of war, star rain, Paw Cup battles, friend codes |
| `intro.js`, `story.js` | Opening story, every line the narrator says, missions |
| `dog.js`, `dogmesh.js` | The dog: skeleton, fur, faces, actions, reactions |
| `fx.js` | Water, foam, bubbles, steam, crumbs, puddles, drops on the glass |
| `sets.js`, `worlds.js`, `light/` | The 3D rooms, their baked light and the time of day (from the clock of the device) |
| `postfx.js` | The film camera: blurred backgrounds, soft glow, colour grade. Skipped without WebGL 2 |
| `fast.js` | The same picture for less work: studio light by formula, soft shadows that only look twice at the edges, light copies of big meshes for the shadow pass, still pieces welded together |
| `full.js` | Full screen from the title, the top bar or the settings. The button follows what the browser really did. Safari on iPhone does not offer it to pages, so the settings explain what to do there |
| `pace.js` | Watches the frame times and picks how fine the picture is. Gives way when the device suffers, climbs back at a room change, remembers the answer |
| `xmas.js` | The Christmas tree and the string lights of the living room |
| `flora.js` | Living grass and leaves: grown from the simple blades of each set, moved by wind, parted by the dog |
| `accessories.js`, `icons.js`, `food.js` | Models for clothes, icons and food |
| `meal.js` | Serving food and pouring water into the bowl |
| `bite.js` | Eating: every bite takes a piece of the dish, soup goes down in its bowl and a shake in its glass |
| `avatar.js` | The player: sculpted face, hair and body, twelve costumes, outfit colour and hood |
| `ui.js`, `uisheet.js`, `art/ui.webp` | Interface helpers and the baked picture sheet |
| `sounds.js`, `snd/` | Sound engine, effects, music and narration (es, en) |

## Real pet (v7)
- `companion.js`: the child's character lives in the rooms, throws the ball, pets, hugs and cheers.
- `lab.js`: dishes invented by the child (form, up to 5 ingredients, name). Every dog has its own tastes. Chocolate, onion and grapes always upset the tummy, with a note about real dogs.
- `health.js`: cold, tummy ache, thorn and fleas, the clinic with thermometer, stethoscope, x-ray and treatment, the sticker album, and the park clean-up. Illness never gets worse and costs nothing.
- Bath rule: the tool in the hand changes only when the child taps another one. The next step blinks and waits.

## Tools
- `node tools/sheet.js path/to/three.min.js` draws `art/ui.webp` again after a change to an icon, food, accessory or character.
- `python3 tools/sound.py <folder with the CC0 sounds>` makes the music, the dog's voice and the effects.
- `python3 tools/voice.py [keys]` records narrator lines from `story.js`.

## Credits
Some effects start from CC0 recordings (public domain). Music, ambience and dog voices are synthesised by `tools/sound.py`. Narration is synthetic speech. 3D uses three.js r128 (MIT).
Progress is saved in the browser of each device.
