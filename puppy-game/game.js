/* game.js: Patitas Felices. State, rooms, care, the main HUD and the loop. The other files hang from the toolbox G built near the end:
   life.js (coins, story, missions, boutique, profiles), homegames.js, intro.js and adventures.js. */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2, UI = window.UI, h = UI.h, ic = UI.ic, ACC = window.ACCESSORIES, Full = window.Full;
  const $ = function (s) { return document.querySelector(s); };
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };

  /* ============ text ============ */
  const TXT = {
    es: {
      tagline: 'Adopta, cuida y juega con tu perrito', play: '¡Jugar!', setupH: '¿Cómo te llamas?', namePh: 'Tu nombre', avatarH: 'Elige tu avatar', next: 'Siguiente',
      adoptH: 'Elige tu perrito', dogPh: 'Nombre del perrito', adopt: '¡Adoptar!', back: 'Volver',
      b_boxer: 'Bóxer', d_boxer: 'Fuerte, payaso y el amigo más fiel.', b_golden: 'Golden Retriever', d_golden: 'Dulce, juguetón y siempre feliz.', b_corgi: 'Corgi', d_corgi: 'Patitas cortas y un corazón enorme.',
      b_dalmatian: 'Dálmata', d_dalmatian: 'Lleno de manchas y de energía.', b_husky: 'Husky', d_husky: 'Ojos azules y muy aventurero.',
      b_pug: 'Pug', d_pug: 'Chiquito, dormilón y muy gracioso.', b_poodle: 'Poodle', d_poodle: 'Esponjoso como una nube.',
      b_shiba: 'Shiba Inu', d_shiba: 'Curioso y con cola de rosquilla.', b_beagle: 'Beagle', d_beagle: 'Gran olfato, le encanta explorar.',
      r_living: 'Sala', r_kitchen: 'Cocina', r_bath: 'Baño', r_salon: 'Salón', r_park: 'Paseo', r_bedroom: 'Cuarto', r_adv: 'Aventura', r_shop: 'Boutique', r_story: 'Misiones', studio: 'Diseñar', studioH: 'Diseña a {n}', custom: 'Diseñar mi perrito', ready: '¡Listo!', surprise: 'Sorpresa', original: 'Original',
      s_food: 'Comida', s_fun: 'Diversión', s_clean: 'Limpieza', s_energy: 'Energía', s_love: 'Amor',
      st_0: 'Cachorro', st_1: 'Jovencito', st_2: 'Adulto', lvl: 'Nivel',
      h_living: 'Lanza la pelota con el dedo o acaricia a {n}', h_kitchen: '¿Qué quiere comer {n}?', h_bath0: 'Frota a {n} con el jabón', h_bath1: 'Pasa el agua hasta quitar toda la espuma', h_next1: '¡Cuánta espuma! Cuando quieras, toca la ducha', h_next2: '¡Ya no hay espuma! Cuando quieras, toca la toalla',
      h_bath2: 'Seca a {n} con la toalla', h_bathDone: '¡{n} quedó brillando!', h_salon: 'Frota a {n} con el cepillo', wardrobe: 'Ropero', like_wow: '¡{n} está feliz! ¡Le encantó!', j_food: '{n} tiene hambre', j_fun: '{n} quiere jugar', j_clean: '{n} quiere un baño', j_energy: '{n} tiene sueño', j_love: '{n} quiere mimos', j_ok: '{n} se siente bien', j_happy: '¡{n} está feliz!', j_super: '¡{n} está súper feliz!', h_wet: 'Primero el jabón. ¡Haz espuma!', g_cups: 'Los vasos', g_catch: 'Atrapa', g_simon: 'Imita', g_hide: 'Escondite', g_cook: 'Cocina Loca', h_brushDone: '¡Qué elegante se ve {n}!',
      h_park: 'Desliza la pelota hacia arriba para lanzarla', h_parkF: 'Desliza el frisbee hacia arriba para lanzarlo', h_tail: '¡Tócale la cola a {n}!', h_walk: 'Toca dónde quieres que vaya {n}. Arrastra para mirar alrededor', tool_walk: 'Pasear', h_bedroom: '¿{n} tiene sueño? Apaga la luz', h_sleep: 'Shhh... {n} está durmiendo',
      r_vet: 'Doctor', h_vet: 'La doctora Lupita cuida a {n}', j_sick: '{n} no se siente bien', h_unwell: '{n} no se siente bien. ¡Llévalo al doctor!', sick_tummy: 'A {n} le duele la pancita. ¡Vamos al doctor!', sick_cold: '¡Achís! {n} se resfrió. ¡Vamos al doctor!', sick_thorn: '¡Ay! {n} tiene una espinita. ¡Vamos al doctor!', sick_fleas: '¡{n} se rasca mucho! Son pulgas. ¡Al doctor!', h_poop: '¡Ups! Toca la popó para recogerla', h_clean: '¡Parque limpio! Gracias por recoger', h_wish: '¡{n} tiene antojo de {f}! Es la primera de la bandeja', h_full: '¡{n} tiene la pancita llena!', h_rinse: 'Primero quita la espuma con la ducha', h_soapFirst: 'Primero ponle jabón', h_locked: 'Este truco se aprende en el nivel {l}',
      h_tired: '{n} tiene sueño. Llévalo a su cuarto', h_bubbles: '¡Revienta las burbujas!',
      t_sit: 'Sentado', t_paw: 'Da la pata', t_spin: 'Vuelta', t_bow: 'Reverencia', t_roll: 'Rueda', t_dance: 'Baila', t_playdead: 'Hazte el dormido', t_flip: 'Voltereta', t_bark: 'Habla',
      toy_bone: 'Juguete', toy_bubbles: 'Burbujas', tool_soap: 'Jabón', tool_shower: 'Ducha', tool_towel: 'Toalla', tool_brush: 'Cepillo', tool_ball: 'Pelota', tool_frisbee: 'Frisbee',
      tool_wild: 'Bichitos', h_treat: 'Agarra la galleta y muévela. {n} la sigue y hace trucos', toy_treat: 'Galleta', h_bug: '¡Una visita! Toca al bichito para saludarlo', h_dig: 'Algo brilla en el suelo. ¡Tócalo!', go_beach: 'Ir a la playa', go_park: 'Ir al parque', sleep: 'Dormir', wake: 'Despertar',
      tab_tricks: 'Trucos', tab_toys: 'Juegos', tab_care: 'Peinar', tab_head: 'Cabeza', tab_eyes: 'Lentes', tab_neck: 'Cuello', tab_back: 'Espalda', none: 'Nada',
      f_kibble: 'Croquetas', f_bone: 'Hueso', f_meat: 'Pollo', f_steak: 'Carne', f_carrot: 'Zanahoria', f_apple: 'Manzana', f_cheese: 'Queso', f_cookie: 'Galleta', f_cupcake: 'Pastelito', f_melon: 'Sandía', f_water: 'Agua', f_milk: 'Leche', f_salmon: 'Salmón', f_egg: 'Huevo', f_rice: 'Arroz', f_pumpkin: 'Calabaza', f_banana: 'Banana', f_berry: 'Arándanos', f_yogurt: 'Yogur', f_peanut: 'Maní', wishOk: '¡Era su antojo!', gMorning: '¡Buenos días, {p}!', gAfter: '¡Buenas tardes, {p}!', gNight: '¡Buenas noches, {p}!',
      levelUp: '¡Nivel {l}!', grew: '¡{n} creció!', newTrick: 'Truco nuevo: {t}', certH: 'Certificado de adopción', certBy: '{p} adoptó a', certPromise: 'Prometo darle comida, baños, juegos y muchísimo amor.',
      ok: '¡A jugar!', myDogs: 'Mis perritos', adoptMore: 'Adoptar otro', profile: 'Mi perfil', days: 'Días juntos', meals: 'Comidas', baths: 'Baños', tricks: 'Trucos', fetches: 'Lanzamientos', pets: 'Mimos',
      save: 'Guardar', close: 'Cerrar', reset: 'Borrar todo', resetAsk: '¿Seguro? Se borran tus perritos y tu perfil.', yes: 'Sí, borrar', no: 'No',
      names: ['Luna', 'Coco', 'Max', 'Nala', 'Toby', 'Mía', 'Rocky', 'Canela', 'Simba', 'Lola', 'Bruno', 'Kira', 'Chispa', 'Galleta', 'Nube', 'Thor'],
    },
    en: {
      tagline: 'Adopt, care for and play with your puppy', play: 'Play!', setupH: "What's your name?", namePh: 'Your name', avatarH: 'Pick your avatar', next: 'Next',
      adoptH: 'Choose your puppy', dogPh: "Puppy's name", adopt: 'Adopt!', back: 'Back',
      b_boxer: 'Boxer', d_boxer: 'Strong, goofy and the most loyal friend.', b_golden: 'Golden Retriever', d_golden: 'Sweet, playful and always happy.', b_corgi: 'Corgi', d_corgi: 'Short legs and a huge heart.',
      b_dalmatian: 'Dalmatian', d_dalmatian: 'Full of spots and energy.', b_husky: 'Husky', d_husky: 'Blue eyes and a love for adventure.',
      b_pug: 'Pug', d_pug: 'Tiny, sleepy and very funny.', b_poodle: 'Poodle', d_poodle: 'Fluffy like a cloud.',
      b_shiba: 'Shiba Inu', d_shiba: 'Curious, with a donut tail.', b_beagle: 'Beagle', d_beagle: 'Great nose, loves to explore.',
      r_living: 'Home', r_kitchen: 'Kitchen', r_bath: 'Bath', r_salon: 'Salon', r_park: 'Walk', r_bedroom: 'Bedroom', r_adv: 'Adventure', r_shop: 'Boutique', r_story: 'Missions', studio: 'Design', studioH: 'Design {n}', custom: 'Design my puppy', ready: 'Done!', surprise: 'Surprise', original: 'Original',
      s_food: 'Food', s_fun: 'Fun', s_clean: 'Clean', s_energy: 'Energy', s_love: 'Love',
      st_0: 'Puppy', st_1: 'Junior', st_2: 'Grown-up', lvl: 'Level',
      h_living: 'Flick the ball with your finger or pet {n}', h_kitchen: 'What does {n} want to eat?', h_bath0: 'Rub {n} with the soap', h_bath1: 'Move the water until all the foam is gone', h_next1: 'So much foam! Tap the shower when you want', h_next2: 'All rinsed! Tap the towel when you want',
      h_bath2: 'Dry {n} with the towel', h_bathDone: '{n} is sparkling clean!', h_salon: 'Rub {n} with the brush', wardrobe: 'Wardrobe', like_wow: '{n} loved it!', j_food: '{n} is hungry', j_fun: '{n} wants to play', j_clean: '{n} wants a bath', j_energy: '{n} is sleepy', j_love: '{n} wants cuddles', j_ok: '{n} feels good', j_happy: '{n} is happy!', j_super: '{n} is super happy!', h_wet: 'Soap first. Make foam!', g_cups: 'The cups', g_catch: 'Catch', g_simon: 'Copy me', g_hide: 'Hide', g_cook: 'Crazy Kitchen', h_brushDone: '{n} looks so fancy!',
      h_park: 'Swipe the ball up to throw it', h_parkF: 'Swipe the frisbee up to throw it', h_tail: 'Touch the tail of {n}!', h_walk: 'Tap where you want {n} to go. Drag to look around', tool_walk: 'Walk', h_bedroom: 'Is {n} sleepy? Turn off the light', h_sleep: 'Shhh... {n} is sleeping',
      r_vet: 'Doctor', h_vet: 'Doctor Lupita takes care of {n}', j_sick: '{n} feels sick', h_unwell: '{n} is not feeling well. Visit the doctor!', sick_tummy: '{n} has a tummy ache. To the doctor!', sick_cold: 'Achoo! {n} caught a cold. To the doctor!', sick_thorn: 'Ouch! {n} has a thorn. To the doctor!', sick_fleas: '{n} is so itchy! Fleas! To the doctor!', h_poop: 'Oops! Tap the poop to pick it up', h_clean: 'Clean park! Thanks for picking up', h_wish: '{n} is dreaming of {f}! It is the first one on the tray', h_full: "{n}'s tummy is full!", h_rinse: 'Rinse off the foam with the shower first', h_soapFirst: 'Use the soap first', h_locked: 'This trick unlocks at level {l}',
      h_tired: '{n} is sleepy. Take them to the bedroom', h_bubbles: 'Pop the bubbles!',
      t_sit: 'Sit', t_paw: 'Shake', t_spin: 'Spin', t_bow: 'Bow', t_roll: 'Roll over', t_dance: 'Dance', t_playdead: 'Play sleepy', t_flip: 'Backflip', t_bark: 'Speak',
      toy_bone: 'Chew toy', toy_bubbles: 'Bubbles', tool_soap: 'Soap', tool_shower: 'Shower', tool_towel: 'Towel', tool_brush: 'Brush', tool_ball: 'Ball', tool_frisbee: 'Frisbee',
      tool_wild: 'Critters', h_treat: 'Grab the treat and move it. {n} follows it and does tricks', toy_treat: 'Treat', h_bug: 'A visitor! Tap the critter to say hello', h_dig: 'Something shines on the ground. Tap it!', go_beach: 'Go to the beach', go_park: 'Go to the park', sleep: 'Sleep', wake: 'Wake up',
      tab_tricks: 'Tricks', tab_toys: 'Games', tab_care: 'Brush', tab_head: 'Head', tab_eyes: 'Glasses', tab_neck: 'Neck', tab_back: 'Back', none: 'None',
      f_kibble: 'Kibble', f_bone: 'Bone', f_meat: 'Chicken', f_steak: 'Steak', f_carrot: 'Carrot', f_apple: 'Apple', f_cheese: 'Cheese', f_cookie: 'Cookie', f_cupcake: 'Pupcake', f_melon: 'Melon', f_water: 'Water', f_milk: 'Milk', f_salmon: 'Salmon', f_egg: 'Egg', f_rice: 'Rice', f_pumpkin: 'Pumpkin', f_banana: 'Banana', f_berry: 'Berries', f_yogurt: 'Yogurt', f_peanut: 'Peanut', wishOk: 'Just what they wanted!', gMorning: 'Good morning, {p}!', gAfter: 'Good afternoon, {p}!', gNight: 'Good evening, {p}!',
      levelUp: 'Level {l}!', grew: '{n} grew up!', newTrick: 'New trick: {t}', certH: 'Adoption certificate', certBy: '{p} adopted', certPromise: 'I promise food, baths, playtime and lots of love.',
      ok: "Let's play!", myDogs: 'My puppies', adoptMore: 'Adopt another', profile: 'My profile', days: 'Days together', meals: 'Meals', baths: 'Baths', tricks: 'Tricks', fetches: 'Throws', pets: 'Cuddles',
      save: 'Save', close: 'Close', reset: 'Erase everything', resetAsk: 'Are you sure? This erases your puppies and profile.', yes: 'Yes, erase', no: 'No',
      names: ['Luna', 'Coco', 'Max', 'Nala', 'Toby', 'Bella', 'Rocky', 'Daisy', 'Simba', 'Lola', 'Bruno', 'Kira', 'Sparky', 'Cookie', 'Cloud', 'Thor'],
    },
  };
  function tr(key, vars) {
    let s = (TXT[store.lang] || TXT.es)[key]; if (s === undefined) s = key;
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }

  /* ============ data ============ */
  const BREED_KEYS = ['boxer', 'golden', 'corgi', 'dalmatian', 'husky', 'pug', 'poodle', 'shiba', 'beagle'];
  const STATS = [['food', 'drum', '#ffa03c'], ['fun', 'ball', '#54e08c'], ['clean', 'tub', '#4fc8ff'], ['energy', 'moon', '#a78bff'], ['love', 'heart', '#ff5c94']];
  const NEED_ROOM = { food: 'kitchen', fun: 'park', clean: 'bath', energy: 'bedroom', love: 'living' };
  const ROOMS = [{ id: 'living', icon: 'sofa', need: 'love' }, { id: 'kitchen', icon: 'bowl', need: 'food' }, { id: 'bath', icon: 'tub', need: 'clean' }, { id: 'salon', icon: 'bow' }, { id: 'park', icon: 'tree', need: 'fun' }, { id: 'bedroom', icon: 'moon', need: 'energy' }, { id: 'vet', icon: 'vet' }];
  const TRICKS = [['sit', 1, 2.2], ['bark', 1, 1.0], ['paw', 1, 2.2], ['spin', 2, 1.2], ['bow', 2, 1.6], ['roll', 3, 2.7], ['dance', 4, 3.2], ['playdead', 5, 3.0], ['flip', 6, 1.3]];
  const STAGES = [{ scale: 0.88, head: 1.24 }, { scale: 1.06, head: 1.14 }, { scale: 1.22, head: 1.06 }];
  const stageOf = function (lvl) { return lvl < 3 ? 0 : lvl < 6 ? 1 : 2; };
  const xpNeed = function (lvl) { return 22 + lvl * 14; };
  const SAVE_KEY = 'patitas.v2', OLD_KEY = 'patitas.v1', SLOTS = window.ACC_SLOTS;

  /* store: this device. state: the profile that is playing now */
  let store = { v: 2, lang: /^es/i.test(navigator.language || 'es') ? 'es' : 'en', sound: true, voice: true, profiles: [], who: 0 };
  function blank() { return { player: null, dogs: [], cur: 0, room: 'living', place: 'park', friends: [], last: Date.now(), coins: 0, own: {}, story: { ch: 0, p: [] }, daily: {}, seen: {}, n: {}, dishes: [], stickers: {} }; }
  let state = blank();
  function tidy(p) {
    const b = blank(); for (const k in b) if (p[k] === undefined || p[k] === null) p[k] = b[k]; if (!p.player || !p.player.name) return null;
    p.player.name = String(p.player.name).slice(0, 14); p.player.avatar = clamp(p.player.avatar | 0, 0, window.Avatar.count - 1); p.player.face = window.Avatar.norm(p.player.avatar, p.player.face); p.player.created = p.player.created || Date.now();
    p.dogs = Array.isArray(p.dogs) ? p.dogs.filter(function (d) { return d && d.stats; }) : []; p.cur = clamp(p.cur | 0, 0, Math.max(0, p.dogs.length - 1)); p.friends = Array.isArray(p.friends) ? p.friends : []; p.dishes = Array.isArray(p.dishes) ? p.dishes.filter(function (q) { return q && q.f && Array.isArray(q.g); }) : []; if (p.room === 'adv' || !WALKIDS[p.room]) p.room = 'living';
    p.dogs.forEach(function (d) { upgrade(d); SLOTS.forEach(function (s) { if (!ACC[s][d.acc[s]]) d.acc[s] = null; else if (ACC[s][d.acc[s]].p !== 0) { p.own[s] = p.own[s] || []; if (p.own[s].indexOf(d.acc[s]) < 0) p.own[s].push(d.acc[s]); } }); }); return p;
  }
  const WALKIDS = { living: 1, kitchen: 1, bath: 1, salon: 1, park: 1, bedroom: 1, vet: 1 };
  /* time passes gently while nobody plays, and never goes down to zero */
  function rested(p) {
    const mins = Math.min(600, Math.max(0, (Date.now() - (p.last || Date.now())) / 60000)); p.last = Date.now();
    p.dogs.forEach(function (d) { if (d.sick && mins > 420) { d.sick = null; d.wellAt = Date.now(); } ['food', 'fun', 'clean', 'energy', 'love'].forEach(function (k) { d.stats[k] = Math.max(Math.min(d.stats[k], 30), d.stats[k] - mins * 0.5); }); d.brush = Math.max(15, d.brush - mins * 0.5); d.stats.energy = Math.min(100, d.stats.energy + mins * 0.8); });
  }
  function upgrade(d) {
    if (!LOOKS[d.breed]) d.breed = 'golden';
    d.look = lookOf(d.breed, d.look); if (!d.power) d.power = { str: 3, spd: 3, mag: 3 };
    if (!d.element) d.element = d.breed === 'boxer' ? 'bolt' : ['fire', 'leaf', 'bolt', 'water'][(BREED_KEYS.indexOf(d.breed) + 3) % 4];
    ['points', 'wins', 'cup', 'statues'].forEach(function (k) { d[k] = d[k] || 0; }); d.best = d.best || {}; d.acc = d.acc || {}; d.n = d.n || {}; return d;
  }
  function newDog(breed, name) {
    return { id: Date.now().toString(36), breed: breed, name: name, stats: { food: 60, fun: 65, clean: 55, energy: 80, love: 70 }, brush: 40, xp: 0, level: 1,
      acc: { head: null, eyes: null, neck: 'red', back: null, body: null, paws: null, aura: null }, born: Date.now(), n: { meals: 0, baths: 0, tricks: 0, fetches: 0, pets: 0 } };
  }
  function cur() { return state.dogs[state.cur]; }
  function save() {
    state.last = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(store)); } catch (e) { /* storage may be unavailable */ }
  }
  function load(hot) {
    const read = function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
    const s = hot && hot.v === 2 && Array.isArray(hot.profiles) ? hot : read(SAVE_KEY);
    if (s && s.v === 2 && Array.isArray(s.profiles)) { store = Object.assign(store, s); store.profiles = store.profiles.map(tidy).filter(Boolean); store.who = clamp(store.who | 0, 0, Math.max(0, store.profiles.length - 1)); }
    else {
      /* a game saved by the first version becomes the first profile. The old save stays where it was */
      const o = read(OLD_KEY); if (o && o.player && Array.isArray(o.dogs)) { store.lang = o.lang === 'en' ? 'en' : 'es'; store.sound = o.sound !== false; const p = tidy(o); if (p) { delete p.v; delete p.lang; delete p.sound; p.coins = 120 + p.dogs.reduce(function (a, d) { return a + d.level * 20 + d.wins * 10; }, 0); store.profiles.push(p); } }
    }
    if (store.profiles.length) state = store.profiles[store.who];
  }
  function usePlayer(i) { store.who = i; state = store.profiles[i]; rested(state); save(); }

  /* ============ sound ============ */
  const snd = window.Sounds({ lang: function () { return store.lang; }, voice: function () { return store.voice; } }), sfx = snd.sfx;
  function initAudio() { snd.init(); }
  function setSound(on) { store.sound = on; snd.set(on); UI.set($('#titleSound'), '{i:' + (on ? 'sound' : 'mute') + '}').firstChild.className = 'e pic'; save(); }
  const XMAS = new Date().getMonth() === 11;
  /* each place has its own air and tune */
  function soundscape() {
    if (mode === 'title') { snd.music('m_story'); snd.place(clock.night > 0.5 ? 'l_night' : 'l_park'); return; }
    if (mode !== 'game') { snd.music('m_story'); snd.place(''); return; }
    const r = state.room; snd.music(sleeping ? 'm_night' : r === 'bedroom' && clock.night > 0.5 ? 'm_night' : r === 'salon' ? 'm_shop' : r === 'park' ? 'm_play' : XMAS && r === 'living' ? 'm_xmas' : 'm_home');
    snd.place(r === 'park' ? (state.place === 'beach' ? 'l_beach' : clock.night > 0.5 ? 'l_night' : 'l_park') : r === 'bedroom' && (sleeping || clock.night > 0.5) ? 'l_night' : '');
  }

  /* ============ scene ============ */
  const canvas = $('#gl');
  const renderer = new T.WebGLRenderer({ canvas: canvas, alpha: false, antialias: !(window.PostFX && window.WebGL2RenderingContext), powerPreference: 'high-performance' }); /* with the film camera on, the edges are smoothed in its own buffer */
  renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.setClearColor(0x2a1440, 1);
  const scene = new T.Scene();
  /* a small softbox studio gives eyes, noses and gold something to reflect */
  (function () {
    const e = new T.Scene(), add = function (c, k, x, y, z, w, hh) { const m = new T.Mesh(new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: 0x5c6478, side: T.BackSide }))); add(0xfff4e0, 5, 5, 8, 6, 8, 6); add(0xbfe0ff, 2.5, -8, 4, 5, 5, 8); add(0xffc9e6, 2, 0, 5, -9, 12, 4); add(0x8a6a4a, 0.8, 0, -8, 0, 20, 20);
    const g = new T.PMREMGenerator(renderer); scene.environment = g.fromScene(e, 0.03).texture; g.dispose();
  })();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  const hemi = new T.HemisphereLight(0xffffff, 0xffd9b8, 0.52); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff4e0, 0.72); sun.position.set(3.5, 7, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -3.4; sun.shadow.camera.right = 3.4; sun.shadow.camera.top = 3.4; sun.shadow.camera.bottom = -3.4; sun.shadow.camera.far = 25; sun.shadow.radius = 1.8; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.035;
  scene.add(sun);
  const rim = new T.DirectionalLight(0xffd6ec, 0.6); rim.position.set(-4, 4, -5); scene.add(rim);
  const ground = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.5, color: 0x2a1236 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const LIGHTS = { def: [0xfff8f0, 0xc89a78, 0.62, 0xffedd2, 1.0], bedroom: [0xa9a4ff, 0x5a3a6a, 0.6, 0xffc890, 0.75], sleep: [0x7f86e8, 0x2c2850, 0.42, 0x8ea0ff, 0.3], park: [0xeaf6ff, 0x8fae60, 0.66, 0xfff0cc, 1.15], salon: [0xffffff, 0xd8a8e8, 0.68, 0xfff4f4, 0.95], race: [0xdcefff, 0x6f9a48, 0.4, 0xfff0cc, 0.78], arena: [0xe8d4ff, 0xb08060, 0.66, 0xffdcb0, 1.1], magic: [0xb8d4ff, 0x3a6a80, 0.62, 0xd8ecff, 0.85] };
  /* the sun comes from the same side as the window painted in each room */
  const SUNX = { living: -3.8, kitchen: 4.2, shelter: -3.6, salon: 2.4, bath: 1.2, bedroom: 2.6, park: 2.6, beach: -2.6, arena: 2.2, camp: 3, sky: -2.4, clinic: 2.4 };
  /* the time of day comes from the clock of the device, or from the settings. dusk and night go from 0 to 1 and blend slowly */
  const clock = { dusk: 0, night: 0, part: 'day', lit: 'def', t: 0 }, sm01 = function (a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  function readClock(snap) {
    const m = store.clock || 'auto', D = new Date(), h = m === 'day' ? 12 : m === 'night' ? 22 : D.getHours() + D.getMinutes() / 60;
    clock.night = 1 - sm01(5.3, 6.3, h) + sm01(18, 19, h); clock.dusk = sm01(5.3, 6.1, h) * (1 - sm01(6.4, 7.3, h)) + sm01(16.6, 17.7, h) * (1 - sm01(18.2, 19, h)); clock.part = clock.night > 0.5 ? 'night' : clock.dusk > 0.45 ? h < 12 ? 'dawn' : 'dusk' : 'day';
    worlds.sky(clock, snap); setLights(clock.lit); document.body.dataset.part = clock.part;
  }
  const LC = new T.Color(), tint = function (c, hex, k) { c.lerp(LC.setHex(hex), k); };
  function setLights(k) { clock.lit = k; const n = /magic|arena|sleep|race/.test(k) ? 0 : clock.night, u = /magic|arena|sleep|race/.test(k) ? 0 : clock.dusk * (1 - clock.night), open = k === 'park', L = k === 'bedroom' && n < 0.5 ? LIGHTS.def : LIGHTS[k] || LIGHTS.def; hemi.color.setHex(L[0]); hemi.groundColor.setHex(L[1]); hemi.intensity = L[2]; sun.color.setHex(L[3]); sun.intensity = L[4]; rim.color.setHex(0xffd6ec); rim.intensity = 0.6;
    if (open) { tint(hemi.color, 0x7f97ff, n * 0.8); tint(hemi.groundColor, 0x2c3566, n * 0.85); hemi.intensity *= 1 - 0.3 * n - 0.1 * u; tint(sun.color, 0xa9c0ff, n); sun.intensity *= 1 - 0.52 * n - 0.12 * u; tint(sun.color, 0xff9a5c, u * 0.8); tint(hemi.color, 0xffb8c8, u * 0.6); tint(rim.color, 0x8fb0ff, n); rim.intensity = 0.6 + 0.5 * n + 0.3 * u; tint(rim.color, 0xff9a70, u * 0.7); }
    else if (k !== 'bedroom') { tint(hemi.color, 0xc9b8ff, n * 0.6); hemi.intensity *= 1 - 0.36 * n - 0.14 * u; tint(sun.color, 0xffb872, n * 0.8 + u * 0.7); sun.intensity *= 1 - 0.24 * n - 0.08 * u; tint(rim.color, 0x9fb0ff, n * 0.7); }
    const side = SUNX[bgNow] || 3.2; sun.position.set(side, k === 'race' ? 9 : 7, k === 'race' ? 3 : 5); sun.userData.off = sun.position.clone(); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); rim.position.x = -side; }
  /* the 3D places. The camera sits on a small rig: it follows the dog and turns a little when you drag */
  const post = window.PostFX ? window.PostFX(renderer) : null, worlds = window.Worlds(scene), fx = window.FX(scene, camera), rig = { x: 0, z: 0, yaw: 0, want: 0 };
  /* how close the camera comes, per activity: [distance, height of the look] */
  const SHOT = { living: [0.94, 0.62], kitchen: [0.8, 0.56], bath: [0.78, 0.9], salon: [0.76, 0.7], park: [1.04, 0.62], bedroom: [0.86, 0.56], vet: [0.86, 0.86] };
  let near = 1, nearNow = 1, shakeT = 0, free = null, camTo = null;
  function placeCam(dt) {
    if (free) { free(dt || 0); return; }
    const k = dt === undefined ? 1 : Math.min(1, dt * 3.2), play = mode === 'game' && dog && !studioOn, w = worlds.now(), open = w && w.def.open;
    const tx = play ? camTo !== null ? camTo : dog.root.position.x * 0.78 : 0, tz = play ? Math.min(0.2, dog.root.position.z * (toys && toys.busy() ? 0.36 : 0.62)) : 0;
    rig.x += (tx - rig.x) * k; rig.z += (tz - rig.z) * k; const e = dt === undefined ? 1 : Math.min(1, dt * 5); camLookNow += (camLook - camLookNow) * e; camSideNow += (camSide - camSideNow) * e; nearNow += (near - nearNow) * (dt === undefined ? 1 : Math.min(1, dt * 2.6));
    const drift = mode === 'title' ? Math.sin(now * 0.16) * 0.2 : play && !ptr ? Math.sin(now * 0.22) * 0.025 : 0; rig.yaw += ((play || mode === 'title' ? rig.want + drift : 0) - rig.yaw) * e;
    const D = camDist * nearNow, sx = rig.x + camSideNow, lim = open ? 9 : 4.5, cx = clamp(sx + Math.sin(rig.yaw) * D, -lim, lim); shakeT = Math.max(0, shakeT - (dt || 0)); const j = shakeT * 0.09;
    camera.position.set(cx + Math.sin(now * 71) * j, 1.1 + 0.6 * nearNow + Math.sin(now * 59) * j, rig.z + Math.cos(rig.yaw) * D); camera.lookAt(sx, camLookNow, rig.z);
    if (play) { const o = sun.userData.off; if (o) { sun.target.position.set(dog.root.position.x, 0, dog.root.position.z); sun.position.copy(o).add(sun.target.position); sun.target.updateMatrixWorld(); } }
  }
  /* what the camera focuses on: the puppy, always. Mini-games stay sharp everywhere */
  const BLUR = { living: 0.62, kitchen: 0.62, bath: 0.42, salon: 0.62, bedroom: 0.7, park: 0.5, vet: 0.55 }, TONE = { bedroom: [1.2, 0.16, 1.08], park: [1, 0.26, 1.08], salon: [0.8, 0.22, 1.04] }, wantFx = { focus: 8, blur: 0, glow: 0.35, tone: null };
  function lens() {
    const play = mode === 'game' && adv && !adv.active() && !home.active(), w = wantFx; w.tone = TONE[state.room]; w.focus = dog ? camera.position.distanceTo(dog.root.position) : 8;
    w.blur = play || mode === 'title' ? (BLUR[state.room] || 0.55) * (studioOn ? 1.5 : handsOn ? 1.35 : 1) : 0; w.glow = play ? (state.room === 'bedroom' ? 0.34 : state.room === 'bath' ? 0.12 : 0.2) : 0.18; return w;
  }
  let studioOn = false, camDist = 7.4, camLook = 0.62, camLookNow = 0.62, camSide = 0, camSideNow = 0;
  const tall = function () { return camera.aspect < 1; }, view = { w: 1, h: 1 };
  /* the picture opens or closes until everything between two heights fits between the bars and the tray */
  const edge = function (q, k, d) { const e = $(q), b = e && !e.hidden && e.getBoundingClientRect(); return b && b.height ? b[k] : d; }, trayTop = function () { return edge('#tabs', 'top', edge('#tray', 'top', view.h - 100)); };
  function fit(y0, y1) {
    const a = edge('.stats', 'bottom', 90) + (tall() ? 56 : 8), z = trayTop() - (tall() ? 10 : 58), f = 2 * Math.tan(camera.fov * Math.PI / 360) * camDist, q = SHOT[state.room] || SHOT.living;
    near = clamp((y1 - y0) * view.h / Math.max(120, z - a) / f, q[0] * 0.92, 1.6); camLook = y1 - (view.h / 2 - a) / view.h * f * near;
  }
  /* where the head ends in each room: height, how much of it grows with the puppy, how far to the front; and what must stay in sight below: height, depth */
  const HEAD = { living: [0.26, 1.27, 0.5, 0, 0.45], kitchen: [0.26, 1.27, 0.5, 0, 1.15], park: [0.26, 1.27, 0.66, 0, 0.6], bath: [0.43, 1.24, 0.27, 0.1, 0.75], salon: [0.43, 1.24, 0.5, 0, 0.8], bedroom: [0.46, 1.04, 0.43, 0.1, 0.8], vet: [0.72, 1.24, 0.28, 0.5, 0.5] }; let nearRoom = 1;
  /* the pixel where a point of the room falls when the camera is n away and looks at that height */
  function pixel(y, z, n, look) { const cy = 1.1 + 0.6 * n, D = camDist * n, dy = look - cy, a = y - cy, b = D - z; return view.h / 2 * (1 - (a * D - b * dy) / (a * dy + b * D) / Math.tan(camera.fov * Math.PI / 360)); }
  /* the height to look at so the bars do not cover the face */
  function lookFor(n) {
    const q = SHOT[state.room] || SHOT.living, H = HEAD[state.room] || HEAD.living, g = dog ? dog.growth : 1, l0 = q[1] + (tall() ? 0.02 : 0), a = edge('.stats', 'bottom', 90) + (tall() ? 34 : 4), top = function (l) { return pixel(H[0] + H[1] * g, H[2] * g, n, l); }; if (top(l0) >= a) return l0;
    let lo = l0, hi = l0 + 1.8; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (top(m) < a) lo = m; else hi = m; } return hi;
  }
  /* any screen, any size of puppy: the bars leave the face free and the tray leaves the paws. Only what does not fit moves the camera back */
  function frameRoom() {
    const q = SHOT[state.room] || SHOT.living, H = HEAD[state.room] || HEAD.living; near = q[0]; camLook = lookFor(near); const z = trayTop() - 6; for (let i = 0; i < 22 && pixel(H[3], H[4], near, camLook) > z; i++) { near *= 1.02; camLook = lookFor(near); } nearRoom = near;
  }
  function resize() {
    const w = canvas.clientWidth, hgt = canvas.clientHeight; if (!w || !hgt) return; view.w = w; view.h = hgt;
    renderer.setPixelRatio(pace.ratio(w * hgt)); renderer.setSize(w, hgt, false); worlds.height(hgt * renderer.getPixelRatio());
    camera.aspect = w / hgt; camDist = 7.4 * Math.max(1, Math.pow(1.15 / camera.aspect, 0.6)); document.documentElement.style.setProperty('--jw', ($('#joy').clientWidth || 440) + 'px');
    if (adv && adv.active()) { camera.updateProjectionMatrix(); return; } if (mode === 'game') frameRoom(); placeCam(); camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  function M(c, r) { return new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: r === undefined ? 0.7 : r }); }
  function mk(geo, m, x, y, z) { const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; return o; }
  const SPH = new T.SphereGeometry(1, 20, 14); SPH.kept = true;
  function sp(m, sx, sy, sz, x, y, z) { const o = mk(SPH, m, x, y, z); o.scale.set(sx, sy, sz); return o; }

  /* props */
  const props = {}; let meal = null;
  (function buildProps() {
    /* food bowl, with its jug and its scoop */
    meal = window.Meal(scene, fx, sfx, snd); props.bowl = meal.bowl; props.foodSlot = meal.slot; props.bowl.position.set(0.95, 0, 0.75);
    /* bathtub */
    const tub = new T.Group(); const white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, side: T.DoubleSide });
    const shell = mk(new T.CylinderGeometry(1.0, 0.82, 0.5, 36, 1, true), white, 0, 0.3, 0); shell.receiveShadow = true; tub.add(shell);
    const rimT = mk(new T.TorusGeometry(1.0, 0.07, 10, 36), M(0xff9ec4, 0.3), 0, 0.55, 0); rimT.rotation.x = Math.PI / 2; tub.add(rimT);
    tub.add(mk(new T.CylinderGeometry(0.82, 0.82, 0.04, 30), white, 0, 0.06, 0));
    [[-0.6, 0.5], [0.6, 0.5], [-0.6, -0.5], [0.6, -0.5]].forEach(function (p) { tub.add(sp(new T.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.3, metalness: 0.6 }), 0.1, 0.08, 0.1, p[0], 0.06, p[1])); });
    const duck = new T.Group(); duck.add(sp(M(0xffd84a, 0.4), 0.11, 0.09, 0.13)); duck.add(sp(M(0xffd84a, 0.4), 0.075, 0.075, 0.075, 0, 0.11, 0.07)); duck.add(sp(M(0xff8a3c, 0.4), 0.035, 0.02, 0.045, 0, 0.1, 0.15));
    duck.position.set(-0.62, 0.42, 0.5); duck.rotation.y = 0.8; tub.add(duck); props.duck = duck;
    tub.scale.set(1.2, 1, 1); props.tub = tub;
    /* bed */
    const bed = new T.Group();
    const cush = sp(M(0xff8fb5, 0.9), 1.15, 0.14, 0.9, 0, 0.1, 0); cush.receiveShadow = true; bed.add(cush);
    const br = mk(new T.TorusGeometry(1.0, 0.18, 16, 48), M(0x8a6bf2, 0.9), 0, 0.16, 0); br.rotation.x = Math.PI / 2; br.scale.set(1.12, 0.95, 1); bed.add(br);
    props.bed = bed;
    /* salon podium */
    const pod = new T.Group(); const pd = mk(new T.CylinderGeometry(1.15, 1.25, 0.14, 40), M(0xe0588f, 0.55), 0, 0.07, 0); pd.receiveShadow = true; pod.add(pd);
    const pr = mk(new T.TorusGeometry(1.2, 0.04, 8, 40), new T.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.3, metalness: 0.6 }), 0, 0.03, 0); pr.rotation.x = Math.PI / 2; pod.add(pr);
    props.podium = pod;
    /* toys */
    props.ball = sp(M(0xc8f03c, 0.95), 0.14, 0.14, 0.14); { /* the seam of a real tennis ball: one closed curve that goes around twice */ const L = []; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU * 2, p = Math.PI / 2 - (Math.PI / 2 - 0.44) * Math.cos(a), q = a / 2 + 0.44 * Math.sin(2 * a); L.push(new T.Vector3(Math.sin(p) * Math.cos(q), Math.sin(p) * Math.sin(q), Math.cos(p)).multiplyScalar(0.985)); } const seam = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(L, true), 110, 0.052, 5, true), M(0xf6fbe6, 0.9)); props.ball.add(seam); }
    const fr = new T.Group(); fr.add(mk(new T.CylinderGeometry(0.26, 0.28, 0.035, 26), M(0xff5c8d, 0.4))); fr.add(mk(new T.CylinderGeometry(0.13, 0.13, 0.045, 24), M(0x4fd0f5, 0.35))); const frr = mk(new T.TorusGeometry(0.26, 0.03, 8, 26), M(0xffc843, 0.4)); frr.rotation.x = Math.PI / 2; fr.add(frr); props.frisbee = fr;
    const bone = new T.Group(), bm = M(0x4fbff5, 0.5); const stick = mk(new T.CylinderGeometry(0.05, 0.05, 0.3, 10), bm); stick.rotation.z = Math.PI / 2; bone.add(stick);
    [[-0.16, 0.045], [-0.16, -0.045], [0.16, 0.045], [0.16, -0.045]].forEach(function (p) { bone.add(sp(bm, 0.065, 0.065, 0.065, p[0], p[1], 0)); }); props.bone = bone;
    const soft = drawTex(function (x) { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(30,12,44,.85)'); g.addColorStop(0.62, 'rgba(30,12,44,.7)'); g.addColorStop(1, 'rgba(30,12,44,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    [['bowl', 1.2, 1.2], ['tub', 2.25, 2.25], ['bed', 3.1, 2.7], ['podium', 3.0, 3.0]].forEach(function (q) { const m = new T.Mesh(new T.PlaneGeometry(q[1], q[2]), new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.75 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.011; props[q[0]].add(m); });
    for (const k in props) { props[k].visible = k === 'foodSlot'; if (k !== 'foodSlot' && k !== 'duck') scene.add(props[k]); }
  })();

  /* ============ particles ============ */
  function drawTex(fn) { const c = document.createElement('canvas'); c.width = c.height = 64; fn(c.getContext('2d')); return new T.CanvasTexture(c); }
  const TEX = {
    heart: UI.tex('heart'), star: UI.tex('sparkle'), zzz: UI.tex('zzz'), note: UI.tex('note'), coin: UI.tex('coin'), fire: UI.tex('fire'), snow: UI.tex('snowflake'), gold: UI.tex('star'), north: UI.tex('northstar'),
    bubble: drawTex(function (x) { x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 3; x.fillStyle = 'rgba(190,235,255,.35)'; x.beginPath(); x.arc(32, 32, 27, 0, TAU); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(22, 20, 7, 4, -0.7, 0, TAU); x.fill(); }),
    drop: drawTex(function (x) { x.fillStyle = 'rgba(120,205,255,.9)'; x.beginPath(); x.moveTo(32, 6); x.bezierCurveTo(56, 40, 48, 58, 32, 58); x.bezierCurveTo(16, 58, 8, 40, 32, 6); x.fill(); }),
    dot: drawTex(function (x) { x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 26, 0, TAU); x.fill(); }),
    leaf: UI.tex('leaf'), fly: UI.tex('butterfly'), spark: drawTex(function (x) { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }),
    square: drawTex(function (x) { x.fillStyle = '#fff'; x.fillRect(12, 20, 40, 24); }),
  };
  const parts = [], SHARP = [TEX.heart, TEX.star, TEX.zzz, TEX.note, TEX.coin, TEX.fire, TEX.gold, TEX.north, TEX.square, TEX.bubble, TEX.drop];
  function spawn(tex, x, y, z, o) {
    o = o || {};
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: SHARP.indexOf(tex) >= 0, alphaTest: SHARP.indexOf(tex) >= 0 ? 0.12 : 0, color: o.color || 0xffffff, blending: tex === TEX.spark ? T.AdditiveBlending : T.NormalBlending }));
    s.position.set(x, y, z); const size = o.size || 0.3; s.scale.setScalar(size); scene.add(s);
    parts.push({ s: s, vx: o.vx || 0, vy: o.vy === undefined ? 0.8 : o.vy, vz: o.vz || 0, g: o.g || 0, life: 0, max: o.life || 1.2, size: size, grow: o.grow || 0, wob: o.wob || 0, floor: o.floor, flap: o.flap });
  }
  function burst(tex, p, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) spawn(tex, p.x + (Math.random() - 0.5) * (o.spread || 0.6), p.y + (Math.random() - 0.5) * (o.spread || 0.6) * 0.7, p.z + (Math.random() - 0.5) * (o.spread || 0.6) + 0.2,
      { vx: (Math.random() - 0.5) * (o.v || 1.2), vy: (o.vy === undefined ? 1 : o.vy) + Math.random() * 0.8, vz: (Math.random() - 0.5) * 0.5, g: o.g || 0, life: (o.life || 1) + Math.random() * 0.4, size: (o.size || 0.28) * (0.7 + Math.random() * 0.6), color: o.colors ? pick(o.colors) : o.color, wob: o.wob });
  }
  function confetti() {
    for (let i = 0; i < 70; i++) spawn(TEX.square, rig.x + (Math.random() - 0.5) * 6, 3.4 + Math.random() * 1.5, rig.z + (Math.random() - 0.5) * 2 + 1, { vx: (Math.random() - 0.5) * 1.5, vy: -0.5 - Math.random(), g: 1.2, life: 2.6, size: 0.14 + Math.random() * 0.1, color: pick([0xff5c8d, 0xffc843, 0x4fbff5, 0x4fcf86, 0x8a6bf2]), wob: 4 });
  }
  function updateParts(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life += dt;
      p.vy -= p.g * dt; p.s.position.x += (p.vx + (p.wob ? Math.sin(p.life * p.wob + i) * 0.4 : 0)) * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      const u = p.life / p.max; p.s.material.opacity = u > 0.7 ? (1 - u) / 0.3 : 1; { const k = p.size * (1 + p.grow * u) * Math.min(1, p.life * 8); p.s.scale.set(p.flap ? k * (0.35 + 0.65 * Math.abs(Math.sin(p.life * 11))) : k, k, 1); }
      if (u >= 1 || (p.floor !== undefined && p.s.position.y < p.floor)) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); }
    }
  }
  /* timers on game time */
  const timers = []; let now = 0;
  function after(sec, fn) { timers.push({ at: now + sec, fn: fn }); }
  function clearTimers() { timers.length = 0; }

  /* ============ the dog in the world ============ */
  let quality = 1;
  /* how fine the picture is, chosen by pace.js. Menus lose their live blur only on the lighter steps */
  const pace = window.Pace(function (s, n) { quality = s.fur; if (dog) dog.setQuality(quality); if (post && post.depth) post.level(s.lens); worlds.quality(quality); fx.quality(s.fx); document.body.classList.toggle('lowfx', n > 3); resize(); });
  let statues = [], adv = null, home = null, life = null, comp = null, lab = null, health = null, toys = null, wild = null, treat = null;
  let dog = null, dogKey = '', mode = 'boot', seq = false, sleeping = false, tool = 'hand', toy = 'ball', livingTab = 'toys';
  /* the bath: stage 0 needs soap, 1 has foam to rinse, 2 is wet and needs the towel. The tool in the hand only changes when the child taps another one */
  const freshBath = function () { return { stage: 0, soap: 0, rinse: 0, dry: 0, top: 0, shake: false, nag: 0 }; }; let bath = freshBath(), bathKeep = null;
  const BATHTOOL = ['soap', 'shower', 'towel'];
  const bubbles = [], DUST = new T.Color(0xf0dcb4); let pawsWet = 0;
  const tmpV = new T.Vector3();

  function makeDog(look, d) {
    if (dog) dog.dispose();
    dog = new Dog(look, { shells: 14 }); dog.setQuality(quality); scene.add(dog.root); dogKey = look.breed;
    if (d) { applyLook(d); dog.autoIdle = true; }
    fx.foam.attach(dog); const me = dog; dog.onIdleBit = function (bit) { if (mode !== 'game' || me !== dog) return; if (bit === 'bark') sfx.bark(pitch()); if (bit === 'yawn') sfx.yawn(); if (bit === 'tease') after(0.5, function () { if (me !== dog || dog.action !== 'tease') return; sfx.yip(pitch()); if (WALK[state.room] && !cur().sick && !wild.near() && (cur().n.tails || 0) < 3) hint('h_tail'); }); };
    dog.onStep = function (side, run) { if (me !== dog || mode === 'title' || adv.active()) return; sfx.step(run ? 0.2 : 0.1); const p = dog.root.position, out = /park|beach|camp/.test(bgNow); if (run && out) fx.puff({ x: p.x, y: 0.08, z: p.z }, { s: 0.16, grow: 1.3, a: 0.4, life: 0.5, c: DUST, v: [(Math.random() - 0.5) * 0.5, 0.35, 0.2] }); if (bgNow === 'beach' || pawsWet > 0) fx.print(p.x + Math.cos(dog.yaw) * side * 0.1 * dog.growth, p.z - Math.sin(dog.yaw) * side * 0.1 * dog.growth, dog.yaw, 0.1 * dog.growth, bgNow === 'beach' ? 0x9a7040 : 0x5a86b0, 0.5, 6); if (pawsWet > 0) pawsWet--; };
    return dog;
  }
  function pitch() { const d = cur(); return d ? [1.5, 1.2, 1][stageOf(d.level)] : 1.3; }
  function applyLook(d) {
    const st = STAGES[stageOf(d.level)]; dog.setGrowth(st.scale, st.head);
    SLOTS.forEach(function (s) { dog.setAccessory(s, d.acc[s] || null); });
    dog.setDirt(clamp((70 - d.stats.clean) / 50, 0, 1)); dog.setMess(clamp((70 - d.brush) / 50, 0, 1)); if (state.room !== 'bath') dog.setWet(0); if (d === cur()) health.apply();
  }
  function mood() { const s = cur().stats; return (s.food + s.fun + s.clean + s.energy + s.love) / 500; }

  /* ============ rooms ============ */
  let bgNow = '', fadeN = 0;
  function setBg(name) {
    if (bgNow === name) return; bgNow = name || ''; rig.want = 0; ground.visible = !name;
    if (!name) { worlds.hide(); return; }
    const f = $('#fade'), n = ++fadeN; f.classList.add('on'); f.offsetWidth; pace.curtain(); const w = worlds.show(name), t0 = performance.now();
    const open = function () { requestAnimationFrame(function () { requestAnimationFrame(function () { if (n === fadeN) f.classList.remove('on'); }); }); };
    Promise.race([w.ready, new Promise(function (ok) { setTimeout(ok, 2500); })]).then(function () { setTimeout(open, Math.max(0, 120 - (performance.now() - t0))); });
  }
  /* the frames on the wall hold a portrait of the current dog */
  function hangPortrait() {
    const w = worlds.now(), d = cur(); if (!w || !w.pics.length) return;
    portrait(d.look, d.acc, function (u) { const i = new Image(); i.onload = function () { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#8fdcff'); g.addColorStop(1, '#fff0c9'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.drawImage(i, 0, 0, 256, 256); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; w.pics.forEach(function (m) { if (m.material.map) m.material.map.dispose(); m.material.map = t; m.material.color.setScalar(w.name === 'bedroom' ? 0.5 : 0.9); m.material.needsUpdate = true; }); }; i.src = u; });
  }
  /* ---- walking around ---- */
  const WALK = { living: [0, 0], kitchen: [-0.35, 0], bedroom: [0, 0], park: [0, 0.4] };
  const ring = new T.Mesh(new T.RingGeometry(0.72, 1, 40), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; ring.renderOrder = 5; scene.add(ring); let ringT = 9, idleT = 0;
  function things() { return statues.map(function (q) { return [q.g.position.x, q.g.position.z, 0.46]; }).concat(props.bowl.visible ? [[props.bowl.position.x, props.bowl.position.z, 0.42]] : []).concat(comp.on() ? [[comp.pos().x, comp.pos().z, 0.2]] : []); }
  function go(x, z, speed, cb, free) {
    const w = worlds.now(), p = dog.root.position; if (w) w.extra = free ? [] : things();
    const path = free === 'straight' ? [[x, z]] : worlds.route(p.x, p.z, x, z, 0.32 + 0.16 * dog.growth), next = function () { const q = path.shift(); if (!q) { if (cb) cb(); return; } dog.moveTo(q[0], q[1], speed, next, path.length > 0); }; next();
  }
  const canPlay = function () { return mode === 'game' && !seq && !sleeping && !studioOn && !home.active() && !adv.active() && !life.shopOpen(); };
  /* idle gestures and strolls give way at once to whatever the player asks for */
  let tricking = false, lifted = null, visit = null, visitT = 26;
  function ready() { if (seq || (tricking && dog.busy())) return false; tricking = false; idleT = 0; if (visit) { visit = null; frameRoom(); } toys.yield(); wild.yield(); treat.yield(); if (dog.busy()) { dog.move = null; dog.play(dog.hold, 0); } return true; }
  function offBed() { if (state.room === 'bedroom' && dog.hold === 'lie') { dog.hold = 'idle'; dog.play('idle', 0); dog.autoIdle = true; } }
  function walkTo(x, z, look) {
    if (sleeping || !ready()) return;
    if (state.room === 'bedroom' && Math.hypot(x, z) < 1.15 && !look) { ring.position.set(x, 0.03, z); ringT = 0; toBed(); return; }
    offBed(); const w = worlds.now(), pad = 0.32 + 0.16 * dog.growth, end = worlds.route(dog.root.position.x, dog.root.position.z, x, z, pad).pop(); if (!look) { ring.position.set(end[0], 0.03, end[1]); ringT = 0; }
    const far = Math.hypot(end[0] - dog.root.position.x, end[1] - dog.root.position.z); go(end[0], end[1], far > 2.6 ? 3.0 : 1.9, function () { if (look) { dog.faceTo(look.x, look.z); dog.play('tilt', 0.9, function () { dog.play('happy', 0.84, function () { dog.face(0.45); }); }); sfx.yip(); } else dog.face(0.45); });
    if (w && Math.random() < 0.5) add('fun', 1);
  }
  function toBed(cb) { const done = function () { dog.setHold('lie'); dog.autoIdle = false; dog.face(0.45); if (cb) cb(); }; if (Math.hypot(dog.root.position.x, dog.root.position.z) < 0.1) { done(); return; } go(0, 0, 1.9, done); }
  const TOUCH = { heart: ['heart', 0.3], star: ['star', 0.3], spark: ['star', 0.24], drop: ['drop', 0.14], bubble: ['bubble', 0.2], leaf: ['leaf', 0.3], petal: ['dot', 0.1, 0xffb2d2], steam: ['dot', 0.16, 0xffffff], fly: ['fly', 0.3] };
  function touchThing(q) {
    const f = TOUCH[q.fx], down = q.fx === 'leaf' || q.fx === 'petal'; burst(TEX[f[0]], q, down ? 12 : 7, { size: f[1], spread: q.r * 1.3, v: 1.3, vy: down ? -0.6 : 0.7, g: down ? 0.4 : 0, life: down ? 2 : 1.3, color: f[2], wob: 3 });
    if (q.fx === 'drop') sfx.splash(); else if (q.fx === 'bubble') sfx.squeak(); else if (down) sfx.whoosh(); else sfx.sparkle(); worlds.hop(q.id); add('fun', 1.5); life.did('touch'); guide.rest();
    if (WALK[state.room] && !seq) walkTo(q.x, q.z + 0.4, q); else if (!dog.busy()) dog.play('tilt', 0.8);
  }
  function wander(dt) {
    ringT += dt; const u = Math.min(1, ringT / 0.7); ring.visible = u < 1; ring.scale.setScalar(0.18 + u * 0.4); ring.material.opacity = (1 - u) * 0.9;
    if (state.room === 'bedroom') { const k = props.bed.scale.x, d = Math.hypot(dog.root.position.x, dog.root.position.z), q = clamp((1.42 * k - d) / (0.4 * k), 0, 1), e = q * q * (3 - 2 * q); dog.root.position.y = 0.16 * k * e; dog.floorY = 0.235 * k * e; }
    if (!WALK[state.room] || seq || sleeping || ptr || dog.busy() || dog.hold === 'lie' || !$('#modal').hidden || studioOn || bubbles.length || treat.on()) { idleT = 0; return; }
    if (!visit && (visitT -= dt) < 0) { visitT = 34 + Math.random() * 26; if (state.room !== 'bedroom' && (state.room !== 'kitchen' || cur().stats.food < 75) && !wild.near() && drops()) return; }
    if ((idleT += dt) > 9) { idleT = -Math.random() * 6; const h0 = WALK[state.room], a = Math.random() * TAU, R = state.room === 'park' ? 2.4 : 1.7; const x = h0[0] + Math.cos(a) * R, z = h0[1] - 0.3 + Math.sin(a) * R * 0.7; if (state.room === 'bedroom' && Math.hypot(x, z) < 1.5) return; go(x, z, 1.3, function () { dog.face(0.45); if (Math.random() < 0.4) dog.play('tilt', 0.9); }); }
  }
  function hint(key, vars, sticky) {
    const el = $('#hint'); UI.set(el, tr(key, Object.assign({ n: cur() ? cur().name : '' }, vars || {}))); el.classList.remove('off');
    clearTimeout(hint.t); if (!sticky) hint.t = setTimeout(function () { el.classList.add('off'); }, 4200);
  }
  function resetWorld() {
    $('#banner').classList.remove('on');
    clearTimers(); seq = false; sleeping = false; toys.leave(); wild.leave(); treat.leave(); comp.hide(); health.leave(); free = null; if (home) home.stop(); life.closeShop(true); if (studioOn) closeStudio(true);
    ['bowl', 'tub', 'bed', 'podium', 'ball', 'frisbee', 'bone'].forEach(function (k) { props[k].visible = false; });
    meal.clear(); falling = null; eater = null; camTo = null;
    bubbles.forEach(function (b) { scene.remove(b.m); }); bubbles.length = 0; parts.forEach(function (p) { scene.remove(p.s); p.s.material.dispose(); }); parts.length = 0; fx.clear(); if (decor) decor.visible = decor.userData.line.visible = false;
    statues.forEach(function (x) { x.dog.dispose(); scene.remove(window.Fast.free(x.g)); }); statues = [];
    scene.add(props.bone); ptr = null;
    tricking = false; if (dog) { dog.root.visible = true; dog.move = null; dog.floorY = 0; dog.root.position.set(0, 0, 0); dog.setHold('idle'); dog.play('idle', 0); dog.still(); dog.face(0.45); dog.autoIdle = true; dog.lookX = dog.lookY = 0; }
    bath = freshBath(); worlds.dim(1, 1, 1); ringT = 9; idleT = 0; visit = null; visitT = Math.max(visitT, 16); rig.want = 0; camSide = 0; guide.hide(); if (lifted) lifted.done = true;
  }
  /* in December there is a tree in the living room and snow in the park */
  let decor = null, decorTick = null, snowT = 0;
  function hangDecor() { if (!XMAS) return; if (!decor) { const tree = window.Xmas.tree(), line = window.Xmas.swag(3.4, 4, 0.17); decor = tree; line.position.set(0, 1.63, -3.47); decorTick = function (t) { tree.userData.anim(t); line.userData.anim(t); }; const g = new T.Group(); g.add(decor); decor = g; scene.add(g); g.userData.line = line; scene.add(line); [[-0.62, 0.55, 'gift', 0.5], [0.6, 0.5, 'gift', 0.4]].forEach(function (q) { const p = window.Icons(q[2]), bb = new T.Box3().setFromObject(p), kk = q[3] / (bb.max.y - bb.min.y); p.scale.setScalar(kk); p.position.set(q[0], -bb.min.y * kk, q[1]); p.rotation.y = q[0]; p.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); g.add(window.Fast.weld(p)); }); } decor.visible = decor.userData.line.visible = true; decor.position.set(tall() ? 1.05 : 1.95, 0, tall() ? -1.5 : -1.1); }
  /* leaving in the middle of a bath does not lose it: foam and water are still there when they come back */
  function keepBath() { if (state.room !== 'bath' || !dog) return; const on = bath.stage || bath.soap > 0.05 || dog.wetT > 0.3; bathKeep = on ? { id: cur().id, bath: Object.assign({}, bath, { shake: false }), wet: dog.wetT, tool: tool, foam: dog.points.map(function (o) { return o.t || 0; }) } : null; }
  function backToBath() { const k = bathKeep; bathKeep = null; if (!k || k.id !== cur().id || k.foam.length !== dog.points.length) return null; bath = k.bath; dog.setWet(k.wet); dog.points.forEach(function (o, i) { o.t = k.foam[i]; }); return k.tool; }
  const PARKHINT = { ball: 'h_park', frisbee: 'h_parkF', walk: 'h_walk' };
  function enterRoom(id, quiet) {
    if (id === 'adv') { if (health.block()) return; sfx.pop(); adv.hub(); return; }
    if (id === 'shop') { life.openShop(); return; }
    const wet = bath.stage === 2 || dog.wetT > 0.4; keepBath(); resetWorld(); state.room = id; tool = 'hand'; if (wet && id !== 'bath') { pawsWet = 14; if (dog.wetT !== undefined && id !== 'vet') { const p = 0.5; after(2.2, function () { if (state.room !== 'bath') health.maybe('cold', p); }); } } else if (!quiet && cur().stats.clean < 27 && id !== 'vet' && id !== 'bath') after(3, function () { health.maybe('fleas', 0.3); }); frameRoom(); const first = !state.seen['r_' + id];
    const d = cur(); let lights = 'def';
    if (id === 'living') { setBg('living'); hint('h_living'); showStatues(d); hangDecor(); hangPortrait(); }
    if (id === 'kitchen') { setBg('kitchen'); props.bowl.visible = true; meal.size([0.92, 1, 1.08][stageOf(d.level)]); if (tall()) props.bowl.position.set(0.34, 0, 0.95); else props.bowl.position.set(0.95, 0, 0.75); dog.root.position.set(-0.35, 0, 0); hint('h_kitchen'); }
    if (id === 'bath') {
      setBg('bath'); props.tub.visible = true; const k = 0.42 + 0.42 * dog.growth; props.tub.scale.set(1.2 * k, k, k); fx.tub.set({ x: 0, y: 0.4 * k, z: 0, rx: 1.12 * k, rz: 0.93 * k }); fx.tub.foam(0.12);
      dog.root.position.set(0, 0.12, 0); dog.floorY = 0.12; dog.setHold('sit'); dog.face(0.3); dog.autoIdle = false; tool = backToBath() || 'soap'; bathHint();
    }
    if (id === 'salon') { setBg('salon'); props.podium.visible = true; dog.root.position.set(0, 0.14, 0); dog.floorY = 0.14; dog.autoIdle = false; tool = 'brush'; lights = 'salon'; hint('h_salon'); }
    if (id === 'park') { setBg(state.place); lights = 'park'; dog.root.position.set(0, 0, 0.4); hint(PARKHINT[toy]); }
    if (id === 'bedroom') { setBg('bedroom'); lights = 'bedroom'; props.bed.visible = true; const k = 0.7 + 0.3 * dog.growth; props.bed.scale.setScalar(k); dog.root.position.set(0, 0.16 * k, 0); dog.floorY = 0.235 * k; dog.setHold('lie'); dog.autoIdle = false; hint('h_bedroom'); hangPortrait(); }
    if (id === 'vet') { setBg('clinic'); health.enter(); hint('h_vet'); }
    $('#hud').dataset.room = id; comp.place(id); toys.enter(id, id === 'living' ? 'ball' : toy === 'walk' ? '' : toy); wild.enter(id); if (id === 'park') health.walk();
    setLights(lights); applyLook(d); buildTray(); buildNav(); frameRoom(); if (!quiet) sfx.whoosh(); soundscape(); guide.rest(first ? 1.4 : 7);
    if (first) { state.seen['r_' + id] = 1; if (!$('#modal').hidden || quiet === 'mute') delete state.seen['r_' + id]; else snd.say('r_' + id, null, 0.6); } else if (!quiet) snd.hush(); save();
  }

  function showStatues(d) {
    const tint = [0xc9743a, 0xc9d3e0, 0xffae1a];
    for (let i = 0; i < d.statues; i++) {
      const g = new T.Group(), sd = new Dog(d.look, { gold: true, cell: 0.03 }); sd.U.uGlowC.value.set(tint[i]).convertSRGBToLinear(); ['head', 'neck'].forEach(function (q) { sd.setAccessory(q, d.acc[q] || null); }); sd.root.traverse(function (o) { if (o.isMesh && !o.isSkinnedMesh && o.material.metalness > 0.8) { o.material = o.material.clone(); o.material.color.copy(sd.U.uGlowC.value); } });
      sd.setGrowth(0.62, 1); sd.yaw = sd.targetYaw = 0.4 - i * 0.15; sd.play(['sit', 'paw', 'dance'][i], 0); for (let k = 0; k < 40; k++) sd.update(0.02); sd.root.position.y = 0.48; sd.floorY = 0.48; sd.updateContact();
      const m = M(0x5a3a78, 0.35); g.add(mk(new T.CylinderGeometry(0.44, 0.5, 0.42, 32), m, 0, 0.21, 0), mk(new T.CylinderGeometry(0.5, 0.5, 0.06, 32), new T.MeshStandardMaterial({ color: sd.U.uGlowC.value, metalness: 0.9, roughness: 0.25 }), 0, 0.45, 0), sd.root);
      const sh = new T.Mesh(new T.PlaneGeometry(1.9, 1.7), sd.blobs[0].material.clone()); sh.material.opacity = 0.8; sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; g.add(sh); g.scale.setScalar(0.88); g.position.set([-2.75, -1.65, 2.05][i], 0, [-0.35, -1.25, -0.5][i]); if (camera.aspect < 1) g.position.set([-1.35, 1.35, 0][i], 0, [-1.5, -1.5, -2.1][i]); scene.add(g); statues.push({ g: g, dog: sd });
    }
  }

  /* ============ stats, xp ============ */
  function add(stat, v) { const s = cur().stats; s[stat] = clamp(s[stat] + v, 0, 100); }
  function gainXp(v) {
    const d = cur(); d.xp += v;
    let up = false;
    while (d.xp >= xpNeed(d.level)) { d.xp -= xpNeed(d.level); d.level++; up = true; }
    if (up) life.earn(20); if (up && adv && adv.active()) { banner(tr('levelUp', { l: d.level })); const st = STAGES[stageOf(d.level)]; dog.setGrowth(st.scale, st.head); } else if (up) after(0.6, function () { levelUp(d); });
    refreshHud();
  }
  function levelUp(d) {
    const before = stageOf(d.level - 1), stg = stageOf(d.level);
    sfx.level(); snd.say('level', null, 0.9); confetti(); banner(stg !== before ? tr('grew', { n: d.name }) : tr('levelUp', { l: d.level }), 0, 'low');
    if (stg !== before) { const st = STAGES[stg]; dog.setGrowth(st.scale, st.head); if (state.room === 'bath' || state.room === 'bedroom') enterRoom(state.room, true); }
    const nt = TRICKS.filter(function (t) { return t[1] === d.level; })[0];
    if (nt) after(2.2, function () { banner(tr('newTrick', { t: tr('t_' + nt[0]) }), 0, 'low'); sfx.win(); buildTray(); });
    if (!seq && !dog.busy() && !sleeping) dog.play('happy', 1.26);
    buildTray(); save();
  }
  /* where: 'low' over the grass, 'high' under the bars, so that it never covers the face of the dog */
  function banner(text, ms, where) { const b = $('#banner'); UI.set(b, text); b.classList.toggle('low', where === 'low'); b.classList.toggle('high', where === 'high'); b.classList.add('on'); clearTimeout(banner.t); banner.t = setTimeout(function () { b.classList.remove('on'); }, ms || 1900); }
  function celebrate(xp) {
    const p = dog.point('head', tmpV); burst(TEX.star, p, 8, { size: 0.3, vy: 0.8 }); burst(TEX.heart, p, 4, { size: 0.3 }); sfx.good(); dog.react('joy', 1, 2); gainXp(xp); comp.cheer();
  }

  /* ============ HUD ============ */
  let gone = {}, joyWas = -1;
  function buildStats() {
    const box = $('#stats'); box.textContent = '';
    STATS.forEach(function (s) { box.append(h('button', { class: 'stat', id: 'st_' + s[0], 'aria-label': tr('s_' + s[0]), style: '--c:' + s[2], on: { click: function () { initAudio(); if (home.active()) return; snd.say('n_' + s[0]); const r = NEED_ROOM[s[0]]; if (r !== state.room) enterRoom(r); else { sfx.tap(); guide.rest(0.1); } } } }, ic(s[1]))); });
    $('#joyHeart').textContent = ''; $('#joyHeart').append(ic('heart')); $('#joyGift').textContent = ''; $('#joyGift').append(ic('gift')); $('#gearBtn').textContent = ''; $('#gearBtn').append(ic('gear')); $('#coinBtn').textContent = ''; $('#coinBtn').append(ic('coin'), h('span', { id: 'coinN', text: String(state.coins) }));
    const R = $('#rightBtns'); R.textContent = '';
    [['story', 'northstar', 'glass', life.story], ['shop', 'shop', 'glass', life.openShop], ['adv', 'trophy', 'advb', function () { enterRoom('adv'); }]].forEach(function (q) { R.append(h('button', { class: q[2], id: 'b_' + q[0], on: { click: function () { initAudio(); if (home.active()) return; q[3](); } } }, ic(q[1]), h('span', { class: 'l', text: tr('r_' + q[0]) }))); });
  }
  function joyPct() { return clamp((mood() - 0.2) / 0.72, 0.04, 1); }
  function joyReady() { return joyPct() > 0.97 && Date.now() - (state.joyAt || 0) > 6 * 60000; }
  function lowNeed() { const s = cur().stats; let low = null; ['food', 'clean', 'energy', 'fun', 'love'].forEach(function (k) { if (s[k] < (k === 'energy' && clock.night > 0.5 ? 70 : 42) && (!low || s[k] < s[low])) low = k; }); return low; }
  /* breed and age under the name. Where the two together would cover the heart of the happiness bar, the breed alone. Measured only when something changes */
  let subKey = '';
  function dogSub(d) {
    const s = $('#dogSub'), b = tr('b_' + d.breed), all = b + ' · ' + tr('st_' + stageOf(d.level)), k = [all, d.name, view.w, view.h, Full.on(), document.fonts && document.fonts.status].join(); if (k === subKey) return;
    s.textContent = all; const tl = $('.tl'), c = $('#dogChip'), j = $('#joy'); if (!c.offsetWidth) return; subKey = k;
    if (j.offsetTop < tl.offsetTop + tl.offsetHeight && tl.offsetLeft + c.offsetLeft + c.offsetWidth > (view.w - j.offsetWidth) / 2 + $('#joyHeart').offsetLeft - 8) s.textContent = b;
  }
  function refreshHud() {
    const d = cur(); if (!d || !state.player) return; const nm = { n: d.name };
    avatarPic($('#playerFace'), state.player); $('#dogLabel').textContent = d.name; dogSub(d); $('#lvl').textContent = d.level; $('#xpRing').style.setProperty('--p', Math.round(d.xp / xpNeed(d.level) * 100));
    portrait(d.look, d.acc, function (u) { if (cur() !== d) return; $('#dogFace').style.background = 'url(' + u + ') center/108%, radial-gradient(circle at 50% 30%,#bfe8ff,#c7a4ff 80%)'; });
    if ($('#coinN')) $('#coinN').textContent = state.coins;
    STATS.forEach(function (s) { const el = $('#st_' + s[0]); if (!el) return; const v = Math.round(d.stats[s[0]]); if (gone[s[0]] !== v) { gone[s[0]] = v; el.style.setProperty('--v', v); el.classList.toggle('low', v < 38); } });
    const j = Math.round(joyPct() * 100), low = lowNeed(); if (j !== joyWas) { joyWas = j; $('#joyFill').style.width = j + '%'; } $('#joyText').textContent = sleeping ? 'Zzz...' : d.sick ? tr('j_sick', nm) : low ? tr('j_' + low, nm) : j > 96 ? tr('j_super', nm) : j > 72 ? tr('j_happy', nm) : tr('j_ok', nm);
    const rd = joyReady(); $('#joyGift').className = rd ? 'ready' : 'wait'; if (rd && !refreshHud.told) { refreshHud.told = 1; sfx.star(); } if (!rd) refreshHud.told = 0;
    document.querySelectorAll('#nav button').forEach(function (b) { const r = ROOMS.filter(function (x) { return x.id === b.dataset.room; })[0]; b.querySelector('.dot').hidden = !(r.need && d.stats[r.need] < 38 || r.id === 'vet' && d.sick); });
    life.badges();
  }
  function takeJoy() {
    if (!joyReady()) { sfx.tap(); snd.say('n_' + (lowNeed() || 'love')); guide.rest(0.1); return; }
    state.joyAt = Date.now(); confetti(); banner(tr('j_super', { n: cur().name }), 0, 'low'); snd.say('bye', null, 0.7); sfx.gift(); life.earn(20, $('#joyGift')); if (!seq && !dog.busy() && !sleeping) dog.play('happy', 1.26); for (let i = 0; i < 14; i++) after(i * 0.06, function () { burst(TEX.heart, dog.point('body', tmpV), 1, { size: 0.34, vy: 1.4, spread: 1.4 }); }); refreshHud();
  }
  function buildNav() {
    const nav = $('#nav'); nav.textContent = '';
    ROOMS.forEach(function (r) { nav.append(h('button', { 'data-room': r.id, class: state.room === r.id ? 'on' : '', on: { click: function () { initAudio(); if (state.room !== r.id) enterRoom(r.id); else { sfx.tap(); if (home.active()) enterRoom(r.id); } } } }, h('span', { class: 'dot', hidden: '' }), ic(r.icon), h('span', { class: 'l', text: tr('r_' + r.id) }))); });
    refreshHud();
  }
  function poseIcon(k) { const e = h('span', { class: 'e' }), d = cur(); photoOf('pose:' + k + JSON.stringify([d.look, SLOTS.slice(0, 6).map(function (s) { return d.acc[s]; })]), { look: d.look, acc: d.acc, pose: k }, function (u) { e.style.backgroundImage = 'url(' + u + ')'; e.classList.add('photo'); }); return e; }
  function avatarPic(el, p) { const k = 'av:' + p.avatar + JSON.stringify(p.face || 0); if (el.dataset.k === k) return; el.dataset.k = k; el.textContent = ''; const e = ic('av_' + p.avatar); el.append(e); const f = window.Avatar.norm(p.avatar), g = window.Avatar.norm(p.avatar, p.face); if (JSON.stringify(f) === JSON.stringify(g)) return; photoOf(k, { n: 200, tilt: 0.02, flat: 1, frame: 3.0 * window.Avatar.FRAME[p.avatar][0], lift: window.Avatar.FRAME[p.avatar][1], make: function () { return window.Avatar.build(p.avatar, p.face, { bust: true }); } }, function (u) { if (el.dataset.k !== k) return; e.className = 'e photo'; e.style.background = 'url(' + u + ') center/contain no-repeat'; }); }
  function item(pic, label, onClick, o) {
    o = o || {}; const b = h('button', { class: 'item' + (o.on ? ' on' : '') + (o.lock ? ' locked' : '') + (o.big ? ' big' : '') + (o.step ? ' step' : ''), on: { click: function () { initAudio(); guide.rest(); onClick(); } } }, o.pose ? poseIcon(o.pose) : ic(pic), h('span', { class: 'l', text: label }));
    if (o.lift) { b.lift = o.lift; b.classList.add('pull'); } if (o.id) b.id = o.id; if (o.lock) b.append(h('span', { class: 'lock', text: '{i:lock}' + o.lock })); return b;
  }
  function tabs(list, curTab, onPick) {
    const box = $('#tabs'); box.textContent = ''; box.hidden = !list; $('#hud').classList.toggle('tabbed', !!list); const P = { tricks: 'pose', toys: 'cups' };
    (list || []).forEach(function (t) { box.append(h('button', { class: t === curTab ? 'on' : '', on: { click: function () { sfx.tap(); onPick(t); } } }, ic(P[t]), tr('tab_' + t))); });
  }
  /* games start here: a dog that feels sick would rather see the doctor */
  function play(n) { if (!/vet|xray/.test(n) && health.block()) return; if (ready()) home.start(n); }
  function buildTray() {
    /* the button under the finger has to live until the finger is up */ if (lifted && !lifted.done) { lifted.late = true; return; }
    const tray = $('#tray'), d = cur(), r = state.room; tray.textContent = ''; tabs(null); const put = function (e) { tray.append(e); }; if (!d) return;
    if (r === 'living') {
      tabs(['toys', 'tricks'], livingTab, function (t) { livingTab = t; if (treat.on()) treat.hide(); buildTray(); tray.scrollLeft = 0; });
      if (livingTab === 'tricks') TRICKS.forEach(function (t) { const lock = d.level < t[1]; put(item('', tr('t_' + t[0]), function () { if (lock) { hint('h_locked', { l: t[1] }); sfx.tap(); } else doTrick(t); }, { lock: lock ? t[1] : 0, pose: t[0] })); });
      else if (treat.on()) treat.tray(put, item);
      else { put(item('f_cookie', tr('toy_treat'), function () { treat.show(); }, { id: 'tr_treat', lift: function (x, y) { return treat.show(true) && treat.grab(x, y, true) ? treat : null; } })); [['cups', 'cups'], ['catch', 'treat'], ['simon', 'pose'], ['hide', 'hide']].forEach(function (q) { put(item(q[1], tr('g_' + q[0]), function () { play(q[0]); })); }); put(item('bone', tr('toy_bone'), playBone)); put(item('bubbles', tr('toy_bubbles'), blowBubbles)); }
    }
    if (r === 'kitchen') { lab.items(put, item, feed); const w = lab.wish(d); if (w) { const b = item('f_' + w, tr('f_' + w), function () { feed(w); }, { id: 'fd_w', lift: feed.lift(w) }); b.classList.add('wish'); b.append(ic('star', 'verdict')); tray.prepend(b); } ['kibble', 'water', 'milk'].concat(Food.ids.filter(function (f) { return !/kibble|water|milk/.test(f); })).forEach(function (f) { if (f !== w) put(item('f_' + f, tr('f_' + f), function () { feed(f); }, { id: 'fd_' + Food.ids.indexOf(f), lift: feed.lift(f) })); }); put(item('pot', tr('g_cook'), function () { play('cook'); }, { id: 'b_cook' })); }
    if (r === 'vet') health.tray(put, item);
    if (r === 'bath') { BATHTOOL.forEach(function (t, i) { const b = item(t, tr('tool_' + t), function () { tool = t; wetTry = 0; sfx.pop(); buildTray(); bathHint(); }, { on: tool === t, big: 1, step: 1, id: 'step_' + t, lift: function () { return takeTool(t); } }); if (bath.stage > i) b.append(ic('check', 'tick')); if (bath.stage === i && tool !== t && (i || d.stats.clean < 96)) b.classList.add('next'); put(b); }); bathRings(true); }
    if (r === 'salon') { put(item('brush', tr('tool_brush'), function () { tool = 'brush'; sfx.pop(); buildTray(); hint('h_salon', null, true); }, { on: tool === 'brush', big: 1, id: 'step_brush', lift: function () { return takeTool('brush'); } })); put(item('hat', tr('wardrobe'), function () { life.openShop(); }, { big: 1 })); put(item('palette', tr('studio'), function () { if (!ready()) return; sfx.pop(); studio(d.look, function () { save(); refreshHud(); }); }, { big: 1 })); }
    if (r === 'park') {
      [['ball', 'tool_ball', 'h_park'], ['frisbee', 'tool_frisbee', 'h_parkF'], ['walk', 'tool_walk', 'h_walk']].forEach(function (q) { put(item(q[0] === 'walk' ? 'paw' : q[0], tr(q[1]), function () { if (seq) return; toy = q[0]; sfx.pop(); hint(q[2]); buildTray(); toys.enter('park', toy === 'walk' ? '' : toy); }, { on: toy === q[0], big: 1, lift: q[0] === 'walk' ? null : function (x, y) { if (toy !== q[0]) { toy = q[0]; toys.enter('park', toy); buildTray(); } hint(q[2]); return toys.grab(x, y, true) ? toys : null; } })); });
      const p = state.place === 'park'; put(item(p ? 'umbrella' : 'tree', tr(p ? 'go_beach' : 'go_park'), function () { state.place = p ? 'beach' : 'park'; enterRoom('park'); }, { big: 1 })); put(item('butterfly', tr('tool_wild'), function () { if (ready()) wild.album(); }, { big: 1 }));
    }
    if (r === 'bedroom') put(item(sleeping ? 'sun' : 'moon', tr(sleeping ? 'wake' : 'sleep'), toggleSleep, { on: sleeping, big: 1 }));
  }
  const ringWas = {};
  function bathRings(force) { [['soap', bath.stage > 0 ? 1 : bath.soap], ['shower', bath.stage > 1 ? 1 : bath.rinse], ['towel', bath.dry]].forEach(function (q) { const v = Math.round(clamp(q[1], 0, 1) * 50) * 2; if (!force && ringWas[q[0]] === v) return; ringWas[q[0]] = v; const e = $('#step_' + q[0]); if (e) e.style.setProperty('--p', v); }); }

  /* the helping hand: when nobody has touched anything for a while it shows the next good thing to do */
  const r0 = function () { return state.room; };
  const guide = {
    t: 7, on: 0, step: null, el: $('#guide'), copy: $('#ghost'), rest: function (s) { this.t = s || 8; this.hide(); }, hide: function () { this.on = 0; this.step = null; this.el.className = ''; this.el.style.opacity = ''; if (this.copy.classList.contains('demo')) { this.copy.className = ''; this.copy.style.opacity = ''; } },
    /* the hand of a demonstration goes with the thing that moves */ hold: function (x, y) { if (this.step) this.hide(); this.on = 0; this.t = Math.max(this.t, 2); this.el.className = 'on hold'; this.el.style.transform = 'translate(' + x + 'px,' + y + 'px)'; },
    /* a thing of the tray goes up to its place with the hand, or gets a tap now and then: both work */
    carry: function (b, to, rub) { return !b ? null : b.lift && Math.random() < 0.7 ? { el: b, to: to, rub2: rub } : { el: b }; },
    pickStep: function () {
      if (cur().sick) return r0() === 'vet' ? { el: $('#b_check') } : { el: $('#nav [data-room=vet]') }; if (r0() === 'vet') return health.checked() ? { el: $('#nav [data-room=living]') } : { el: $('#b_check') };
      if (treat.on()) return { flick: 1, at: function () { const q = treat.at(); return q ? tmpV.copy(q) : tmpV.set(rig.x, 0, 1); } };
      const s = cur().stats, need = lowNeed(), r = state.room, done = { living: s.love > 70, kitchen: s.food > 88, bath: s.clean > 96 && bath.stage === 0 && bath.soap < 0.05, salon: cur().brush > 92, park: s.fun > 88, bedroom: s.energy > 92 }[r];
      if (done && joyReady()) return { el: $('#joyGift') }; if (done && need && NEED_ROOM[need] !== r) return { el: $('#st_' + need) };
      if (done) { const low = ['kitchen', 'bath', 'park', 'bedroom'].filter(function (q) { return q !== r && s[ROOMS.filter(function (x) { return x.id === q; })[0].need] < 75; })[0]; return low ? { el: $('#nav [data-room=' + low + ']') } : clock.night > 0.5 && r !== 'bedroom' && s.energy < 92 ? { el: $('#nav [data-room=bedroom]') } : r === 'living' ? this.carry($('#tr_treat'), function () { return dog.point('mouth', tmpV); }) || { el: $('#tray .item') } : { el: $('#b_adv') }; }
      if (r === 'kitchen') return this.carry($(lab.wish(cur()) ? '#fd_w' : '#fd_0'), function () { return tmpV.copy(props.bowl.position).setY(0.3); }); if (r === 'bedroom') return { el: $('#tray .item') }; if (r === 'park' && wild.mound() && Math.random() < 0.6) return { at: function () { const q = wild.mound(); return q ? tmpV.copy(q) : tmpV.set(rig.x, 0, 1); } }; if (r === 'park') return toys.at() ? { flick: 1, at: function () { const q = toys.at(); return q ? tmpV.copy(q) : tmpV.set(rig.x, 0, 1); } } : { at: function () { return tmpV.set(rig.x + 1.1, 0, -1.2); } }; if (r === 'bath' && tool !== BATHTOOL[bath.stage]) return this.carry($('#step_' + BATHTOOL[bath.stage]), function () { return dog.point('body', tmpV); }, 1); return { rub: 1, at: function () { return dog.point('body', tmpV); } };
    },
    update: function (dt) {
      if (mode !== 'game' || ptr || seq || sleeping || home.active() || studioOn || life.shopOpen() || !$('#modal').hidden || bubbles.length || adv.active()) { if (this.on) this.hide(); this.t = Math.max(this.t, 3); return; }
      if (!this.on) { if ((this.t -= dt) > 0) return; this.step = this.pickStep(); if (!this.step || (!this.step.el && !this.step.at)) { this.t = 8; return; } this.on = this.step.to ? 6 : 5.5; this.el.className = 'on ' + (this.step.to ? 'hold' : this.step.rub ? 'rub' : this.step.flick ? 'flick' : 'tap');
        const b = this.step.el; if (b && trayEl.contains(b)) { const a = b.getBoundingClientRect(), q = trayEl.getBoundingClientRect(); if (a.left < q.left || a.right > q.right) trayEl.scrollTo({ left: trayEl.scrollLeft + a.left - q.left - (q.width - a.width) / 2, behavior: 'smooth' }); }
        if (this.step.to) { this.copy.replaceChildren(b.firstChild.cloneNode(true)); this.copy.className = 'demo'; } }
      if ((this.on -= dt) <= 0) { this.rest(10); return; } let x, y; const st = this.step;
      if (st.el) { const b = st.el.getBoundingClientRect(); if (!b.width) { this.rest(5); return; } x = b.left + b.width / 2; y = b.top + b.height * 0.5; if (st.to) {
          const c = (6 - this.on) % 3, u = sm01(0.55, 1.65, c), p = st.to().project(camera), r = canvas.getBoundingClientRect(), a = clamp(c / 0.25, 0, 1) * clamp((3 - c) / 0.3, 0, 1), up = Math.sin(u * Math.PI) * 26; x += ((p.x + 1) / 2 * r.width + r.left - x) * u; y += ((1 - p.y) / 2 * r.height + r.top - y) * u - up; if (st.rub2 && c > 1.6) { x += Math.sin((c - 1.6) * 9) * 34; y += Math.cos((c - 1.6) * 7) * 10 - 10; }
          this.el.style.opacity = a; this.copy.style.opacity = c < 0.4 ? 0 : a * 0.92; this.copy.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; } } else { const p = st.at().project(camera), r = canvas.getBoundingClientRect(); x = (p.x + 1) / 2 * r.width; y = (1 - p.y) / 2 * r.height; }
      this.el.style.transform = 'translate(' + clamp(x, 30, innerWidth - 60) + 'px,' + clamp(y, 30, innerHeight - 70) + 'px)';
    },
  };
  guide.el.append(ic('point'));

  /* ============ care actions ============ */
  function doTrick(t) {
    if (!ready()) return; if (cur().sick && /spin|flip|dance|roll/.test(t[0])) { health.block(); return; } tricking = true;
    const d = cur(); sfx.tap(); dog.face(0.25);
    if (t[0] === 'bark') { sfx.bark(pitch()); after(0.45, function () { sfx.bark(pitch()); }); }
    if (t[0] === 'spin' || t[0] === 'flip') sfx.whoosh(); if (t[0] === 'flip') after(0.95, function () { shakeT = 0.18; sfx.thud(); land(); }); if (t[0] === 'roll') after(0.5, function () { sfx.cloth(); }); if (t[0] === 'paw') after(0.4, function () { sfx.yip(pitch()); }); if (t[0] === 'playdead') sfx.whine(pitch());
    if (t[0] === 'dance') [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4].forEach(function (w, i) { after(w, function () { sfx.note([0, 2, 4, 2, 3, 1, 4][i]); spawn(TEX.note, dog.root.position.x + (Math.random() - 0.5) * 1.6, 1.6, dog.root.position.z + 0.3, { vy: 0.7, life: 1.2, size: 0.34, wob: 3 }); }); });
    dog.play(t[0], t[2], function () { add('fun', 7); add('love', 3); add('energy', -1.5); d.n.tricks++; tricking = false; celebrate(5); life.earn(1, dog); life.did('trick'); dog.face(0.45); });
  }
  function land() { const p = dog.root.position; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; fx.puff({ x: p.x + Math.cos(a) * 0.3, y: p.y + 0.06, z: p.z + Math.sin(a) * 0.3 }, { v: [Math.cos(a) * 1.1, 0.25, Math.sin(a) * 1.1], s: 0.18, a: 0.4, life: 0.55, c: DUST }); } }
  function playBone() {
    if (!ready()) return; seq = true;
    dog.mouthSlot.add(props.bone); props.bone.position.set(0, 0, 0.04); props.bone.rotation.set(0, 0, 0); props.bone.scale.setScalar(0.8); props.bone.visible = true;
    sfx.squeak(); dog.play('shake', 1.1, function () {
      dog.play('chew', 1.8, function () { sfx.happy(pitch()); dog.play('happy', 0.84, function () { sfx.squeak(); dog.play('bow', 1.0, function () { props.bone.visible = false; scene.add(props.bone); seq = false; add('fun', 12); add('energy', -2); celebrate(4); }); }); }); [0.1, 0.5, 0.95, 1.4].forEach(function (w) { after(w, function () { sfx.squeak(); burst(TEX.star, dog.point('mouth', tmpV), 2, { size: 0.16 }); }); });
    });
  }
  /* a soap film: clear in the middle, a rainbow at the rim and two little windows of light. It writes depth so the camera keeps it in focus */
  const SOAP = new T.ShaderMaterial({ transparent: true, depthWrite: true,
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ vec3 N = normalize(n); float r = 1.0 - clamp(dot(N, normalize(v)), 0.0, 1.0), rim = pow(r, 2.4); vec3 c = 0.62 + 0.38 * cos(6.283 * (r * 1.5 + N.y * 0.35 + vec3(0.0, 0.33, 0.67))); float s = smoothstep(0.05, 0.02, abs(length((N.xy - vec2(-0.42, 0.5)) * vec2(1.0, 1.5)) - 0.05) - 0.05) * 0.95 + smoothstep(0.1, 0.05, length(N.xy - vec2(0.5, -0.52))) * 0.6; gl_FragColor = vec4(mix(c, vec3(1.0), s), clamp(0.05 + rim * 0.8 + s, 0.0, 0.95)); }' });
  function blowBubbles() {
    if (!ready()) return; sfx.whoosh(); hint('h_bubbles');
    const w = tall() ? 2.6 : 4.4;
    for (let i = 0; i < 11; i++) { const m = new T.Mesh(SPH, SOAP), k = 0.13 + Math.random() * 0.12; m.scale.setScalar(k); m.position.set(rig.x + (Math.random() - 0.5) * w, 0.3 + Math.random() * 0.6, rig.z + 0.6 + Math.random() * 1.2); scene.add(m); bubbles.push({ m: m, vy: 0.25 + Math.random() * 0.3, ph: Math.random() * 6, r: k }); }
    dog.play('bark', 0.7); sfx.yip(pitch());
  }
  function popBubble(i) {
    const b = bubbles[i], p = b.m.position; for (let k = 0; k < 9; k++) { const a = Math.random() * TAU, y = Math.random() * 2 - 1; fx.spray(p, Math.cos(a), y, Math.sin(a), 1.8, 0.014); } scene.remove(b.m); bubbles.splice(i, 1);
    sfx.bub(); add('fun', 3); gainXp(1); dog.react('snap', 1, 0.35); if (!seq && !dog.busy()) { dog.faceTo(p.x, p.z + 1); dog.play('happy', 0.42); } if (!bubbles.length) { celebrate(3); life.earn(3, dog); dog.face(0.45); }
  }
  /* ============ the meal ============
     Water and milk are poured from a jug, kibble slides out of a scoop, everything else drops in. The dog waits for it, walks up and
     eats with a pose worked out for its own muzzle, so the lips reach the food and nothing goes through the bowl. */
  let falling = null, bowlW = 0, eater = null; const mouthAt = new T.Vector3(), mouthNow = function () { return dog.point('mouth', mouthAt); };
  const boxH = new T.Box3();
  /* walks to the bowl (or to a dish on the floor) and eats or drinks. o: { at, food height h, base, rim, r, out, N, water, from, bite(i, k), end }
     model, s, inner: what is eaten, its size and the colour inside. Every bite takes a piece of it, see bite.js. Soup is eaten inside its own bowl and a glass is drunk from the straw */
  /* a thing to eat stands on its plate and is never taller than a puppy can reach. It is measured on its own: on a table or in another corner of the room it has the same size */
  function sizeUp(m, s, top) { const P = m.parent, p0 = m.position.clone(); if (P) P.remove(m); m.position.set(0, 0, 0); m.scale.setScalar(1); m.updateMatrixWorld(true); boxH.setFromObject(m); m.position.copy(p0); if (P) P.add(m); const lo = boxH.min.y > 0.05 ? boxH.min.y : 0, h = boxH.max.y - lo, k = Math.min(s, top / h); m.children.forEach(function (c) { c.position.y -= lo; }); m.scale.setScalar(k); return { s: k, h: h * k, r: Math.max(-boxH.min.x, boxH.max.x, -boxH.min.z, boxH.max.z) * k }; }
  function dine(o) {
    const at = o.at, wait = o.after || after, q0 = o.model && o.model.children[0], c = q0 && q0.userData.cup, top = Math.min(o.h, 0.54), sip = c && c.sip ? o.s * c.sip - 0.055 : 0, hi = sip || (c ? o.s * c.top : top), lo = sip || (c ? o.s * c.low : o.water ? o.low : top * 0.3), fx0 = o.from || [-0.35, 0], dx = at.x - fx0[0], dz = at.z - fx0[1], L = Math.hypot(dx, dz) || 1;
    const M = dog.setMeal(Object.assign({ water: o.water, y0: o.base + hi, y1: o.base + lo, rim: o.rim, r: o.r, fr: Math.max(o.fr || 0, 0.3), base: o.base, out: o.out, foot: o.out, N: o.N }, c && c.rim ? { base: o.base + o.s * 0.1, rim: o.base + o.s * c.rim, r: o.s * c.r, fr: o.s * 0.3, out: o.s * c.out } : null));
    const E = o.model ? window.Bite(o.model, { h: o.h, r: o.fr, y0: hi, y1: lo, N: o.N, dog: [-dx / L, -dz / L], inner: o.inner }) : null; eater = E;
    return { M: M, E: E, spot: [at.x - dx / L * M.reach, at.z - dz / L * M.reach], wait: [at.x - dx / L * (M.reach + 0.5), at.z - dz / L * (M.reach + 0.5)],
      eat: function () { dog.faceTo(at.x, at.z); for (let i = 0; i < o.N; i++) wait(M.lead + (i + M.hit) * M.per, function () { if (E) E.bite(mouthNow); o.bite(i, 1 - (i + 1) / o.N); }); dog.play(o.water ? 'drink' : 'eat', M.dur, o.end); } };
  }
  /* from: where the hand let it go */
  function feed(id, from) {
    const di = typeof id === 'object' ? id : null; if (di && health.block()) return; if (!ready()) return; seq = true; const d = cur(), f = di ? lab.stats(di) : Food.menu[id], full = d.stats.food > 96, wet = f.wet === 1, bp = props.bowl.position, K0 = meal.k, craving = !di && lab.wish(d) === id;
    meal.clear(); meal.plate(!!di); camTo = bp.x * (tall() ? 1.25 : 0.72); const model = wet ? null : di ? Food.dish(di.f, di.g) : Food.serve(id), bits = model ? model.children[0].children.slice() : []; let h0 = 0.14, sc = 1, fr = 1; if (model) { const q = sizeUp(model, di ? 1.08 : 1, di ? 0.5 : 0.4); sc = q.s; h0 = q.h * K0; fr = q.r * K0; props.foodSlot.add(model); }
    const N = wet ? 13 : id === 'kibble' ? 5 : 4, base = props.foodSlot.position.y * K0, line = dine({ at: bp, water: wet, model: id === 'kibble' ? null : model, s: sc * K0, inner: di ? null : Food.inner[id], h: wet ? meal.surface(1) - base : h0, base: base, fr: fr, low: meal.surface(0.3) - base, rim: (di ? 0.062 : meal.RIM) * K0, r: (di ? 0.44 : 0.325) * K0, out: (di ? 0.51 : 0.43) * K0, N: N,
      bite: function (i, k) {
        const m = dog.point('mouth', tmpV).clone(); if (wet) { sfx.lap(); meal.lap(m, 0.3 + 0.7 * k); if (f.milk && i % 3 === 0) meal.drip(m, true); return; }
        const sip = line.E && line.E.wet(); bowlW = sip ? 0.1 : 0.3; if (sip) sfx.lap(); else sfx.munch(); after(sip ? 0.2 : 0.34, function () { if (sip) sfx.lap(); else sfx.munch(); const q = dog.point('mouth', tmpV); fx.crumbs({ x: q.x, y: q.y, z: q.z }, 5, { colors: f.c, v: 0.55, up: 0.5, s: 0.017 }); });
        if (id === 'kibble') for (let j = Math.floor(bits.length * k); j < bits.length; j++) bits[j].visible = false;
        fx.crumbs({ x: bp.x + (m.x - bp.x) * 0.6, y: Math.max(0.24, m.y), z: bp.z + (m.z - bp.z) * 0.6 }, 7, { colors: f.c, v: 0.9, up: 1.7, s: 0.018 }); if (f.wet) for (let j = 0; j < 4; j++) { const a = Math.random() * TAU; fx.spray({ x: bp.x + Math.cos(a) * 0.12, y: 0.28, z: bp.z + Math.sin(a) * 0.12 }, Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4, 1.4, 0.012); } if (f.like === 'cream' && i === 2) spawn(TEX.star, m.x, m.y + 0.3, m.z + 0.2, { size: 0.3 });
      },
      end: function () {
        if (model) { if (line.E && line.E.cup) model.userData.done = true; else { props.foodSlot.remove(window.Fast.free(model)); eater = null; } } camTo = null; frameRoom(); add('food', f.v); add('love', 2); if (!wet) add('clean', -1.5); add('energy', 2); d.n.meals++; d.poo = 1; life.did('eat');
        const home0 = function () { go(-0.35, 0, 1.8, function () { dog.face(0.45); seq = false; }, 'straight'); };
        if (di) { bowlW = 0.5; dog.react('lick', 1, 1); go(line.wait[0], line.wait[1], 1.6, function () { dog.face(0.3); lab.react(di, function (o) { const pay = o.coins + (o.wish ? 15 : 0); if (pay) life.earn(pay, dog); if (o.res !== 'sick') { gainXp(6); } buildTray(); home0(); }); }, 'straight'); return; }
        if (full) hint('h_full'); lab.learn(d, [id]); const loved = lab.taste(d, id) > 0;
        /* it licks its lips and the last drops fall from the chin */
        dog.react('lick', 1, wet ? 1.5 : 1.2); if (wet) { sfx.gulp(); for (let i = 0; i < 7; i++) after(0.12 + i * 0.17, function () { const m = dog.point('mouth', tmpV); meal.drip({ x: m.x, y: m.y - 0.03, z: m.z }, f.milk); }); }
        const finish = function () {
          if (craving) { d.wish.ok = 1; life.earn(15, dog); banner(tr('wishOk'), 0, 'low'); snd.say('yum', null, 0.3); sfx.win(); for (let i = 0; i < 8; i++) after(i * 0.1, function () { burst(TEX.heart, dog.point('head', tmpV), 2, { size: 0.34, spread: 1.1 }); }); buildTray(); }
          else if (loved || f.like === 'wow' || f.like === 'cream') { burst(TEX.heart, dog.point('head', tmpV), 7, { size: 0.32 }); hint('like_wow'); }
          if (full || Math.random() < 0.25) after(0.2, function () { dog.react('snap', 0.6, 0.3); sfx.burp(); const m = dog.point('mouth', tmpV); fx.puff(m, { s: 0.14, a: 0.5, v: [0, 0.4, 0.8], c: new T.Color(0xd8f5a8) }); });
          after(0.25, function () { dog.play('happy', 0.84, function () { dog.face(0.45); seq = false; }); celebrate(6); life.earn(2, dog); sfx.happy(pitch()); });
        };
        after(wet ? 1.25 : 0.75, function () { go(-0.35, 0, 1.9, function () { dog.face(0.35); after(0.25, finish); }, 'straight'); });
      } });
    const approach = function () { near = nearRoom * 0.8; camLook = SHOT.kitchen[1]; camTo = bp.x * (tall() ? 0.8 : 0.6); go(line.spot[0], line.spot[1], 2.4, line.eat, 'free'); };
    dog.react('ears', 0.4, 0.8); dog.react('joy', 1, 2.2); sfx.yip(pitch());
    if (wet || id === 'kibble') { /* it sits by the bowl and watches while it is served */
      after(0.2, function () { go(line.wait[0], line.wait[1], 3, function () { dog.faceTo(bp.x, bp.z); dog.play('tilt', 1.1); }, 'free'); near = nearRoom * 0.86; camLook = lookFor(near); }); const go2 = function () { if (dog.busy() && !dog.move) dog.play(dog.hold, 0); approach(); };
      if (wet) meal.pour(!!f.milk, go2); else meal.scoop(bits, go2); return;
    }
    model.position.y = 2.2; if (from) { props.foodSlot.updateMatrixWorld(true); props.foodSlot.worldToLocal(from); model.position.set(clamp(from.x, -2.4, 1.6), clamp(from.y, 0.7, 2.6), clamp(from.z, -1.4, 1.2)); } sfx.whoosh(); falling = { m: model, x: model.position.x, z: model.position.z, T: Math.sqrt(model.position.y / 6), t: 0, v: 0, n: 0, hit: function (first) { bowlW = first ? 1 : 0.4; sfx.plate(); if (first) { sfx.thud(); shakeT = 0.12; fx.crumbs({ x: bp.x, y: 0.32, z: bp.z }, 12, { colors: f.c, v: 1.1, up: 2.2, s: 0.022 }); fx.puff({ x: bp.x, y: 0.3, z: bp.z }, { s: 0.3, a: 0.4, life: 0.5 }); } } };
    after(0.55, approach);
  }
  /* a dish in the hand: the dog cannot take its eyes off it. Let go over the kitchen and it lands in the bowl, over the tray and it goes back */
  feed.lift = function (id) {
    return function (x, y) {
      if (!canPlay() || health.block() || !ready()) return null; const p = new T.Vector3(), look = function () { return p; }, aim = function (x, y) { const b = props.bowl.position; toys.room(x, y - 40, toys.screen(tmpV.set(b.x, 0.6, b.z)).d, p); p.y = Math.max(0.3, p.y); }; aim(x, y); let lick = 0.5;
      sfx.yip(pitch()); dog.play('eager', 0); dog.watch = look; dog.react('ears', 0.4, 0.8);
      const rest = function () { if (dog.watch === look) dog.watch = null; if (dog.action === 'eager') dog.play(dog.hold, 0); };
      return { dish: 1, move: aim, end: rest, tick: function (dt) { if (dog.action === 'eager') dog.face(clamp(Math.atan2(p.x - dog.root.position.x, 2), -0.9, 0.9)); if ((lick -= dt) < 0) { lick = R1(0.9, 1.8); if (Math.random() < 0.6) { dog.react('lick', 1, 1); const m = dog.point('mouth', tmpV); meal.drip({ x: m.x, y: m.y - 0.03, z: m.z }); } else sfx.pant(); } }, up: function (cancel, x, y) { rest(); if (cancel) { sfx.whine(pitch()); dog.react('ears', -0.6, 1); return; } aim(x, y); feed(id, p); } };
    };
  };
  function wear(slot, id, preview) {
    const d = cur(); if (!preview) d.acc[slot] = id; dog.setAccessory(slot, id); const g = dog.slots[slot]; if (g && id) { g.userData.pop = 0; popping = g; }
    if (id) { sfx.zip(); sfx.sparkle(); burst(TEX.star, dog.point(slot === 'head' || slot === 'eyes' ? 'head' : 'body', tmpV), 9, { size: 0.24, spread: 0.9 }); } else sfx.cloth();
    if (!dog.busy()) dog.play(id ? (slot === 'paws' ? 'happy' : 'spin') : 'tilt', id ? (slot === 'paws' ? 0.84 : 1.0) : 0.8);
    if (id && !preview) { add('fun', 3); add('love', 2); gainXp(2); life.did('wear'); } if (!preview) save();
  }
  let popping = null;
  function toggleSleep() {
    if (seq) return; if (!sleeping && dog.hold !== 'lie') { seq = true; sfx.tap(); toBed(function () { seq = false; toggleSleep(); }); return; }
    sleeping = !sleeping; sfx.toggle();
    if (sleeping) { const k = clock.night > 0.5 ? 1 : 0.4; worlds.dim(0.3 * k, 0.33 * k, 0.62 * k); setLights('sleep'); sfx.yawn(); dog.play('yawn', 1.4, null); dog.hold = 'sleep'; hint('h_sleep', null, true); near = SHOT.bedroom[0] * 0.86; }
    else { worlds.dim(1, 1, 1); setLights('bedroom'); dog.hold = 'lie'; frameRoom(); dog.play('yawn', 1.5, function () { sfx.happy(pitch()); }); hint('h_bedroom'); gainXp(3); }
    if (sleeping) comp.play('night', true); else comp.calm(); soundscape(); buildTray(); refreshHud();
  }
  let throws = 0;

  /* ============ hands on the dog: runs every frame while the finger is down ============ */
  const lv = { l_soap: 0, l_shower: 0, l_towel: 0, l_brush: 0 }, vel3 = new T.Vector3(), nrm = new T.Vector3(), hp = new T.Vector3(), bodyP = new T.Vector3(); let petN = 0, wetTry = 0, zone = null, zoneN = 0, tummy = 0, boops = 0;
  function useTool(dt) {
    for (const k in lv) lv[k] = 0; let spraying = false; if (dog) dog.rub = Math.max(0, dog.rub - dt * 5);
    if (ptr && !ptr.toy && mode === 'game' && !seq && !sleeping && !studioOn && !home.active() && !life.shopOpen() && performance.now() - ptr.t > 60) {
      setRay({ clientX: ptr.x, clientY: ptr.y }); const hit = ray.intersectObjects(dog.hits, false)[0]; dog.point('body', bodyP); const d = cur(), g = dog.growth, speed = ptr.sp || 0, f = clamp(speed / 340, 0, 1); ptr.sp = speed * Math.exp(-dt * 7);
      if (hit) hp.copy(hit.point); else { const tt = bodyP.clone().sub(ray.ray.origin).dot(ray.ray.direction); ray.ray.at(tt, hp); }
      const near1 = hit || (ptr.onDog && hp.distanceTo(bodyP) < 1.1 * g); vel3.set(ptr.vx || 0, -(ptr.vy || 0), 0).multiplyScalar(0.003); nrm.copy(hp).sub(bodyP); nrm.y *= 0.7; nrm.z += 0.55; nrm.normalize(); const isHead = hp.y > bodyP.y + 0.34 * g;
      if (near1) { guide.rest(); idleT = 0; }
      if (tool === 'hand' && hit && ptr.dist > 14) {
        dog.touch(hp, 0.9 * f + 0.2, vel3); petN += f * dt; add('love', 13 * f * dt); add('fun', 3.5 * f * dt); if ((zoneN = (zoneN + 1) % 4) === 0) zone = toys.zone(ptr.x, ptr.y, ray);
        if (dog.action === 'belly') { /* on its back for as long as it lasts: it kicks and laughs */ if (f > 0.12) dog.rub = 1; if (f > 0.2 && every('giggle', 0.9, dt)) pick([sfx.yip, sfx.happy, sfx.pant, sfx.yip])(pitch()); }
        else {
          dog.petting = 0.7;
          if (f > 0.15) {
            const ear = zone && zone.name === 'ear', low = !isHead && hp.y < bodyP.y + 0.04 * g; dog.react('squint', isHead ? 0.75 : 0.3, 0.25); dog.react('lean', ear ? zone.side * 0.9 : clamp((hp.x - bodyP.x) * 2.2, -1, 1), 0.3); if (ear || low) dog.react('kick', 1, 0.3); /* the spot behind the ear moves the leg by itself */
            if (low && WALK[state.room] && !cur().sick && (!dog.busy() || !dog.move)) { tummy += dt * (0.5 + f); if (tummy > 1) { tummy = 0; tricking = false; toys.yield(); treat.yield(); dog.play('belly', 999); dog.rub = 1; sfx.happy(pitch()); } } else tummy = Math.max(0, tummy - dt * 0.5);
          }
        }
        if (Math.random() < dt * 5 * f) { spawn(TEX.heart, hp.x + (Math.random() - 0.5) * 0.3, hp.y + 0.15, hp.z + 0.3, { vy: 0.95, life: 1.1, size: 0.2 + Math.random() * 0.2, wob: 3 }); if (Math.random() < 0.5) sfx.heart(); }
        lv.l_towel = 0.07 * f; if (petN > 1.7) { petN = 0; d.n.pets++; gainXp(3); life.did('pet'); sfx.happy(pitch()); burst(TEX.heart, dog.point('head', tmpV), 6, { size: 0.3 }); life.earn(1, dog); }
      }
      if (tool === 'soap' && near1) {
        fx.tool.show('soap', hp, nrm, vel3); lv.l_soap = 0.25 + 0.75 * f;
        if (f > 0.05) { fx.foam.rub(hp, dt * (0.8 + 5 * f), 0.46 * g); fx.foam.tub = Math.min(1, fx.foam.tub + dt * 0.11 * f); dog.touch(hp, 0.7, vel3); dog.setWet(0.35); dog.react(isHead ? 'squint' : 'lean', isHead ? 1 : clamp((hp.x - bodyP.x) * 2, -1, 1), 0.3); if (hp.y < bodyP.y) dog.react('kick', 0.8, 0.2);
          if (Math.random() < dt * 15 * f) fx.bubble({ x: hp.x, y: hp.y, z: hp.z + 0.15 }); if (Math.random() < dt * 9 * f) fx.fleck(hp, [vel3.x * 0.9 + (Math.random() - 0.5), 0.6 + Math.random(), 0.5 + Math.random() * 0.8]); if (Math.random() < dt * 4) fx.ripple((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 0.9, 0.5); if (Math.random() < dt * 2 * f) sfx.bub(); }
        if (bath.stage === 0) { bath.soap = clamp(fx.foam.cover / 0.55, 0, 1); d.stats.clean = Math.max(d.stats.clean, Math.min(60, d.stats.clean + dt * 7 * f)); dog.setDirt(clamp((1 - bath.soap) * (70 - d.stats.clean) / 50, 0, 1)); if (bath.soap >= 1) { bathStage(1); bath.sneeze = Math.random() < 0.6; } }
        else if (bath.stage === 2 && fx.foam.cover > 0.12) { bath.top = 0; bath.dry = 0; bath.shake = false; bathStage(1, true); }
        if (bath.stage === 1) { bath.top = Math.max(bath.top, fx.foam.cover); bath.rinse = clamp(1 - fx.foam.cover / Math.max(0.2, bath.top), 0, 1); }
      }
      if (tool === 'shower' && state.room === 'bath') {
        spraying = true; const dx = hp.x - bodyP.x, dy = hp.y - bodyP.y, r = Math.hypot(dx, dy); if (r > 1.5) { hp.x = bodyP.x + dx / r * 1.5; hp.y = bodyP.y + dy / r * 1.5; } hp.y = Math.max(0.35, hp.y); fx.shower.hold(hp, hp.x > bodyP.x - 0.1 ? 0.55 : -0.55); lv.l_shower = 0.9; wetTry += dt;
        if (Math.random() < dt * 9) fx.puff({ x: hp.x + (Math.random() - 0.5) * 0.5, y: hp.y + 0.1, z: hp.z + 0.2 }, { v: [(Math.random() - 0.5) * 0.3, 0.55, 0.1], s: 0.34, grow: 2.4, a: 0.5, life: 1.8, lift: 0.4 }); if (Math.random() < dt * 0.5) fx.lens(1);
        if (near1) {
          fx.foam.rinse(hp, dt * 1.3, 0.4 * g); dog.setWet(1); dog.setDirt(clamp((70 - d.stats.clean) / 60, 0, 1)); dog.touch(hp, 0.8, vel3.set(0, -1, 0)); if (isHead) { dog.react('squint', 1, 0.3); dog.react('ears', -0.5, 0.3); dog.react('nod', 0.6, 0.2); } else if (Math.random() < dt * 0.8) dog.react('shiver', 0.7, 0.4); if (Math.random() < dt * 0.35) { dog.react('snap', 1, 0.8); sfx.lap(); }
          d.stats.clean = Math.max(d.stats.clean, Math.min(bath.stage ? 90 : 45, d.stats.clean + dt * 14)); if (Math.random() < dt * 5) fx.puddle((Math.random() - 0.5) * 3.2, 0.9 + Math.random() * 0.5, 0.2);
        }
        if (bath.stage === 1) { bath.top = Math.max(bath.top, fx.foam.cover, 0.2); bath.rinse = clamp((1 - fx.foam.cover / bath.top) / 0.88, 0, 1); if (fx.foam.cover < 0.06) { fx.foam.fill(0); bath.rinse = 1; bath.shake = true; bathStage(2); } }
        else if (bath.stage === 0) { bath.soap = clamp(fx.foam.cover / 0.55, 0, 1); if (wetTry > 5) { wetTry = -6; hint('h_wet', null, true); } }
        else if (near1) { bath.dry = 0; bath.shake = true; }
      }
      if (tool === 'towel' && near1) {
        fx.tool.show('towel', hp, nrm, vel3); lv.l_towel = 0.12 + 0.6 * f; dog.touch(hp, 1, vel3); dog.react('lean', clamp((hp.x - bodyP.x) * 2.4, -1, 1), 0.3); if (isHead) dog.react('squint', 1, 0.25); dog.petting = 0.5;
        if (bath.stage < 2) { if (bath.stage === 0) dog.setWet(Math.max(0, dog.wetT - dt * f * 0.4)); if (f > 0.2 && (wetTry += dt) > 1.6) { wetTry = -5; bathHint(); if (bath.stage) { dog.play('tilt', 1); sfx.bub(); } } }
        else { bath.dry += dt * (0.05 + f * 0.22); dog.setWet(Math.max(0, 1 - bath.dry)); if (Math.random() < dt * 8 * f) spawn(TEX.star, hp.x, hp.y, hp.z + 0.3, { vy: 0.6, life: 0.8, size: 0.2 }); if (Math.random() < dt * 6 * f) fx.puff(hp, { s: 0.16, a: 0.35, v: [vel3.x * 0.3, 0.4, 0.3], life: 0.7 }); if (bath.dry >= 1) allClean(); }
      }
      if (tool === 'brush' && near1 && state.room === 'salon') {
        fx.tool.show('brush', hp, nrm, vel3); lv.l_brush = 0.75 * f; dog.touch(hp, 1, vel3); dog.petting = 0.6; dog.react('lean', clamp((hp.x - bodyP.x) * 1.8, -1, 1), 0.3); if (isHead) dog.react('squint', 0.7, 0.3); const was = d.brush; d.brush = Math.min(100, d.brush + dt * 24 * f); add('love', dt * 4 * f); dog.setMess(clamp((70 - d.brush) / 50, 0, 1));
        if (d.brush < 97 && Math.random() < dt * 14 * f) { const c = dog.geoColor && d.look.main; fx.tuft(hp, new T.Color(c || '#dd9238').convertSRGBToLinear()); } if (Math.random() < dt * 7 * f) spawn(TEX.star, hp.x + (Math.random() - 0.5) * 0.3, hp.y, hp.z + 0.3, { vy: 0.6, life: 0.9, size: 0.2 });
        if (d.brush >= 100 && was < 100) { hint('h_brushDone'); add('clean', 5); ptr = null; sfx.star(); dog.play('spin', 1.0); celebrate(10); life.earn(5, dog); life.did('brush'); for (let i = 0; i < 10; i++) after(i * 0.07, function () { burst(TEX.star, dog.point('body', tmpV), 2, { size: 0.3, spread: 1.5 }); }); }
      }
      if (state.room === 'bath') bathRings();
    }
    if (!spraying) fx.shower.off(); bathIdle(); for (const k in lv) snd.loop(k, lv[k]);
  }
  /* a tool that comes out of the tray with the finger works as soon as it touches the dog */
  function takeTool(t) { if (!canPlay()) return null; tool = t; wetTry = 0; sfx.pop(); $('#tray').querySelectorAll('.item').forEach(function (b) { b.classList.toggle('on', b.id === 'step_' + t); b.classList.remove('next'); }); if (state.room === 'bath') bathHint(); else hint('h_salon', null, true); return 'tool'; }
  /* a step is complete: a star, a tick, and the next tool blinks in the tray. The hand keeps what it was holding */
  function bathStage(i, quiet) { bath.stage = i; wetTry = 0; buildTray(); if (quiet) return; sfx.ok(); if (i === 1) snd.say('r_bath1', null, 0.3); hint('h_next' + i, null, true); burst(TEX.star, dog.point('body', tmpV), 12, { size: 0.3, spread: 1.4 }); }
  function bathHint() { const t = BATHTOOL.indexOf(tool), foam = fx.foam.cover > 0.05 || bath.stage === 1; hint(t === 0 ? 'h_bath0' : t === 1 ? (foam ? 'h_bath1' : bath.stage === 2 ? 'h_next2' : 'h_wet') : bath.stage === 2 ? 'h_bath2' : foam ? 'h_rinse' : 'h_wet', null, true); }
  /* what the dog does by itself waits until the finger is up */
  function bathIdle() {
    if (state.room !== 'bath' || ptr || seq || dog.busy()) return;
    if (bath.shake) { bath.shake = false; if (!bath.shook) snd.say('r_bath2', null, 0.2); bath.shook = true; shakeDry(); return; }
    if (bath.sneeze && bath.stage === 1) { bath.sneeze = false; sfx.sneeze(); dog.play('sneeze', 1.0); after(0.55, function () { const m = dog.point('mouth', tmpV); for (let i = 0; i < 12; i++) fx.fleck(m, [(Math.random() - 0.5) * 1.6, Math.random() * 1.2, 1.4 + Math.random() * 1.6]); for (let i = 0; i < 6; i++) fx.bubble(m); }); }
  }
  /* the big shake: water everywhere, even on the glass */
  function shakeDry() { seq = true; after(0.35, function () { sfx.shake(); dog.play('shake', 1.25, function () { seq = false; sfx.sneeze(); dog.play('sneeze', 0.9); }); [0.12, 0.34, 0.56, 0.78].forEach(function (w, i) { after(w, function () { fx.shakeOff(dog, 1, i === 0 ? 60 : 85); fx.lens(6); shakeT = 0.12; for (let k = 0; k < 4; k++) fx.puddle((Math.random() - 0.5) * 3.4, 0.7 + Math.random() * 0.9, 0.4); }); }); }); }
  function allClean() {
    const d = cur(); bath = freshBath(); ptr = null; seq = true; d.stats.clean = 100; dog.setDirt(0); dog.setWet(0); add('love', 6); d.n.baths++; tool = 'hand'; hint('h_bathDone', null, true); snd.say('r_bath3', null, 0.4); buildTray(); sfx.star(); state.n.baths = (state.n.baths || 0) + 1;
    for (let i = 0; i < 16; i++) fx.puff(dog.point('body', tmpV), { v: [(Math.random() - 0.5) * 2, Math.random() * 1.2, Math.random()], s: 0.25, a: 0.55, life: 0.9 }); for (let i = 0; i < 22; i++) after(i * 0.05, function () { fx.bubble(dog.point('body', tmpV), 0.03 + Math.random() * 0.06); if (i % 3 === 0) burst(TEX.star, dog.point('body', tmpV), 2, { size: 0.34, spread: 1.6 }); });
    dog.play('shake', 0.7, function () { dog.play('happy', 1.26, function () { seq = false; }); sfx.happy(pitch()); }); celebrate(15); life.earn(10, dog); life.did('bath');
  }
  const BIT = { happy: 0.84, bark: 0.84, bow: 1.2, tilt: 1.2, paw: 1.5, pounce: 1.25, chase: 1.93, boop: 0.95, sneeze: 1.0 };
  /* nose, paws, ears, tail, head and back: every part answers in its own way */
  function tapDog(e) {
    if (sleeping || !ready()) return; const q = hitDog(e), z = toys.zone(e.clientX, e.clientY, ray), n = z ? z.name : '', roomy = WALK[state.room] && dog.hold !== 'lie' && !cur().sick, back = function () { if (WALK[state.room]) dog.face(0.45); }; guide.rest(); add('fun', 1.5); add('love', 1);
    if (n === 'nose') { sfx.squeak(); burst(TEX.star, z.at, 5, { size: 0.18, spread: 0.25 }); if (++boops % 4) dog.play('boop', BIT.boop); else { sfx.sneeze(); dog.play('sneeze', BIT.sneeze); after(0.55, function () { const m = dog.point('mouth', tmpV); for (let i = 0; i < 9; i++) fx.spray(m, (Math.random() - 0.5) * 1.2, Math.random() * 0.5, 1, 2.0, 0.011); }); } return; }
    if (n === 'paw') { sfx.yip(pitch()); dog.play('paw', BIT.paw); after(0.42, function () { sfx.ok(); burst(TEX.star, dog.b.leg1d.getWorldPosition(tmpV), 7, { size: 0.22, spread: 0.3 }); }); return; }
    if ((n === 'tail' || dog.action === 'tease') && roomy) { /* round and round after its own tail, until it sees stars */
      const c = cur(); c.n.tails = (c.n.tails || 0) + 1; $('#hint').classList.add('off'); sfx.whoosh(); dog.play('chase', BIT.chase, function () { back(); dog.tiltDir = -1; dog.play('tilt', BIT.tilt); sfx.whine(pitch()); for (let i = 0; i < 7; i++) after(i * 0.11, function () { const p = dog.point('head', tmpV), a = i * 1.35, r = 0.3 * dog.growth; spawn(TEX.star, p.x + Math.cos(a) * r, p.y + 0.24 * dog.growth, p.z + Math.sin(a) * r, { vx: -Math.sin(a) * 0.5, vz: Math.cos(a) * 0.5, vy: 0.05, life: 0.8, size: 0.2 }); }); }); after(1, function () { sfx.yip(pitch()); }); return;
    }
    if (n === 'ear') { sfx.whine(pitch()); dog.tiltDir = z.side; dog.react('ears', -0.7, 0.9); dog.play('tilt', BIT.tilt); burst(TEX.heart, z.at, 3, { size: 0.24 }); return; }
    burst(TEX.heart, dog.point('head', tmpV), 3, { size: 0.28 }); const top = q && q.y > dog.point('body', tmpV).y + 0.3 * dog.growth; if (roomy && top && Math.random() < 0.4) { kiss(); return; }
    const k = pick(!roomy ? ['bark', 'tilt', 'paw'] : top ? ['happy', 'tilt', 'bark'] : ['happy', 'bow', 'pounce', 'bark']); k === 'tilt' ? sfx.whine(pitch()) : sfx.bark(pitch()); if (k === 'pounce') after(1.0, land); dog.play(k, BIT[k]);
  }
  /* it runs up to the glass, stands on two legs and licks the screen. own: nobody asked for it, and any other wish of the player ends it */
  function kiss(own) {
    const p = dog.root.position, x0 = p.x, z0 = p.z, R0 = state.room, V0 = own ? visit = {} : null, off = function () { return V0 !== null && visit !== V0; }, end = function () { if (own) visit = null; else seq = false; }; if (!own) seq = true; sfx.yip(pitch()); go(clamp(rig.x, -0.8, 0.8), 1.25, own ? 2.4 : 3.2, function () {
      if (off()) return;
      const T0 = tall(); dog.face(0); near = SHOT[R0][0] * (T0 ? 0.78 : 0.84); camLook = T0 ? 0.86 : 1.22 * dog.growth; /* on a wide screen the face stays under the bars */ if (!T0) after(0.45, function () { if (dog.action === 'kiss' && !off()) camLook = clamp(dog.point('head', tmpV).y - 0.3, 0.8, 1.7); }); dog.play('kiss', 2.3, function () { if (off()) return; frameRoom(); if (own && ptr) { visit = null; return; } go(x0, z0, 1.9, function () { if (off()) return; dog.face(0.45); end(); }); }); [0.55, 0.95, 1.35, 1.75].forEach(function (w, i) { after(w, function () { if (off()) return; sfx.lap(); fx.lens(i % 2 ? 1 : 2); burst(TEX.heart, dog.point('head', tmpV), 2, { size: 0.3, spread: 0.9 }); }); }); after(2.0, function () { if (off()) return; sfx.happy(pitch()); add('love', 3); });
    });
  }
  /* nobody called: now and then the dog comes by itself. It kisses the glass, or it sits by its bowl, makes it rattle and looks at the player */
  function drops() {
    if (cur().sick) return false; if (state.room !== 'kitchen') { kiss(true); return true; }
    const V0 = visit = {}, b = props.bowl.position, g = dog.growth, dx = -1.3 - 0, dz = -0.55, l = Math.hypot(dx, dz), r = 0.36 + 0.56 * g, off = function () { return visit !== V0; };
    go(b.x + dx / l * r, b.z + dz / l * r, 1.9, function () {
      if (off()) return; dog.faceTo(b.x, b.z); dog.play('paw', 1.5, function () { if (off()) return; dog.face(0.15); sfx.whine(pitch()); dog.react('ears', -0.6, 1.4); dog.play('tilt', 1.4, function () { if (off()) return; visit = null; dog.react('lick', 1, 1); }); });
      [0.45, 0.85, 1.2].forEach(function (w) { after(w, function () { if (off()) return; bowlW = 0.8; sfx.cup(); }); });
    }, 'free'); return true;
  }

  /* ============ the air of every place: steam, bubbles, dust in the light, snow, petals ============ */
  let foggy = false; const airT = {}; function every(k, s, dt) { airT[k] = (airT[k] === undefined ? Math.random() * s : airT[k]) - dt; if (airT[k] > 0) return false; airT[k] = s * (0.6 + Math.random() * 0.8); return true; }
  const WARM = new T.Color(0xfff2dc), R1 = function (a, b) { return a + Math.random() * (b - a); };
  function ambient(dt) {
    const q = fx.q || 1, x = rig.x, z = rig.z, fog = mode === 'game' && bgNow === 'bath' && !adv.active(); if (fog !== foggy) { foggy = fog; $('#lens').classList.toggle('fog', fog); } if (adv.active()) return;
    if (bgNow === 'bath') {
      const hot = bath.stage || bath.soap > 0.1 || tool === 'shower' && ptr ? 1 : 0.55;
      if (every('steam', 0.13 / hot / q, dt)) fx.puff({ x: R1(-1.0, 1.0), y: 0.5, z: R1(-0.7, 0.6) }, { v: [R1(-0.1, 0.1), R1(0.4, 0.8), 0.03], s: R1(0.4, 0.75), grow: 2.1, a: 0.6 + hot * 0.2, life: R1(2.4, 3.8), lift: 0.55, drag: 1.1 });
      if (every('mist', 0.8 / q, dt)) fx.puff({ x: R1(-2.6, 2.6), y: R1(0.2, 1.3), z: R1(-1.6, -0.9) }, { v: [R1(-0.12, 0.12), 0.1, 0], s: 1.0, grow: 1.6, a: 0.36, life: 5, lift: 0.12 }); if (every('bub', 0.65, dt)) fx.bubble({ x: R1(-1, 1), y: 0.5, z: R1(-0.4, 0.6) }, R1(0.02, 0.06), [R1(-0.15, 0.15), R1(0.25, 0.5), 0]); if (every('rip', 0.5, dt)) fx.ripple(R1(-0.8, 0.8), R1(-0.5, 0.6), 0.35); if (every('drip', 5, dt) && !ptr) { sfx.drip(); fx.ripple(R1(-0.7, 0.7), 0.4, 0.9); }
    } else if (bgNow === 'kitchen') {
      const p = potAt(); if (p && every('pot', 0.2 / q, dt)) fx.puff(p, { v: [R1(-0.06, 0.06), R1(0.35, 0.6), 0], s: 0.2, grow: 3, a: 0.55, life: R1(1.6, 2.6), lift: 0.5, c: WARM });
      if (falling === null && props.foodSlot.children.length && !props.foodSlot.children[0].userData.done && every('hot', 0.16, dt)) fx.puff({ x: props.bowl.position.x + R1(-0.1, 0.1), y: 0.45, z: props.bowl.position.z }, { v: [0, 0.4, 0], s: 0.13, grow: 2.4, a: 0.5, life: 1.2, lift: 0.4 });
    } else if (bgNow === 'park' || bgNow === 'beach' || bgNow === 'camp') {
      if (XMAS && bgNow === 'park') { if (every('snow', 0.075 / q, dt)) spawn(Math.random() < 0.25 ? TEX.snow : TEX.spark, x + R1(-4.5, 4.5), R1(2.6, 3.8), z + R1(-3, 2), { vx: R1(-0.2, 0.1), vy: -R1(0.45, 0.8), life: 6, size: R1(0.05, 0.13), wob: 1.4, floor: 0.03 }); }
      if (clock.night > 0.5) { if (every('glowfly', 0.42, dt)) spawn(TEX.spark, x + R1(-3.6, 3.6), R1(0.25, 1.7), z + R1(-2.6, 0.9), { vx: R1(-0.18, 0.18), vy: R1(-0.02, 0.09), life: R1(2.5, 4.5), size: R1(0.07, 0.14), wob: 2.6, color: 0xe8ff8a }); }
      else if (!XMAS && bgNow === 'park' && every('petal', 0.7, dt)) spawn(Math.random() < 0.5 ? TEX.leaf : TEX.dot, x + 4, R1(1.2, 3), z + R1(-2, 1), { vx: -R1(0.5, 0.9), vy: -0.2, life: 6, size: R1(0.07, 0.14), wob: 2, color: Math.random() < 0.5 ? 0xffc4dc : 0xffffff, floor: 0.03 });
      if (clock.night < 0.5 && every('fly', 7, dt)) { const s = Math.random() < 0.5 ? -1 : 1; spawn(TEX.fly, x + s * 3, R1(0.9, 1.7), z + R1(-0.6, 0.8), { vx: -s * 0.55, vy: 0.02, life: 9, size: 0.2, wob: 5, flap: 1 }); if (dog && !dog.busy() && !ptr) { dog.lookX = s * 0.8; } } if (bgNow === 'beach' && every('spray', 0.35, dt)) fx.puff({ x: x + R1(-4, 4), y: 0.15, z: -4.3 }, { v: [0.1, 0.5, 0.3], s: 0.35, a: 0.3, life: 1.3 });
    } else if (bgNow === 'salon') { if (every('glam', 0.24, dt)) spawn(TEX.star, x + R1(-2.4, 2.4), R1(0.4, 2.4), z + R1(-1.4, 0.6), { vy: 0.12, life: 1.2, size: R1(0.05, 0.14) }); if (every('scent', 1.3, dt)) fx.puff({ x: R1(-2, 2), y: 0.3, z: -1 }, { v: [0, 0.25, 0], s: 0.4, grow: 1.8, a: 0.14, life: 3, c: new T.Color(0xffc9e6) }); }
    else if (bgNow === 'bedroom') { if (every('moon', 0.4, dt)) spawn(TEX.gold, x + R1(-2.4, 2.4), R1(0.9, 2.6), z + R1(-1.4, 0.4), { vy: 0.05, life: 2.6, size: R1(0.04, 0.1) }); }
    else if (bgNow === 'living' && XMAS && decor && decor.visible && every('tree', 0.22, dt)) spawn(TEX.spark, decor.position.x + R1(-0.5, 0.5), R1(0.4, 1.8), decor.position.z + 0.4, { vy: 0.02, life: 0.8, size: 0.1, color: pick([0xff6a7a, 0xffd23f, 0x7de0ff, 0x8dff9c]) });
    if (every('mote', 0.22, dt)) spawn(TEX.spark, x + R1(-3.5, 3.5), R1(0.2, 2.8), z + R1(-1.5, 1.5), { vx: 0.08, vy: 0.08 + Math.random() * 0.1, life: 4, size: R1(0.035, 0.085), wob: 1, color: /bedroom|sky/.test(bgNow) ? 0xffd98a : 0xfff4d0 });
  }
  /* the saucepan drawn in the kitchen set always simmers */
  function potAt() { const w = worlds.now(), t = w && w.taps.filter(function (q) { return q.fx === 'steam'; })[0]; return t ? tmpV.set(t.x, t.y + t.r * 0.7, t.z) : null; }

  /* what the dog trails behind, bought at the boutique */
  let auraT = 0, auraA = 0;
  function aura(dt, D, id) {
    const def = id && ACC.aura[id]; if (!def || (auraT -= dt) > 0) return; const k = def.fx, p = D.point('body', tmpV), g = D.growth, a = auraA += 2.4, x = p.x + Math.cos(a) * 0.62 * g, z = p.z + Math.sin(a) * 0.5 * g; auraT = { fire: 0.07, bubble: 0.2, snow: 0.13, north: 0.12 }[k] || 0.24;
    if (k === 'bubble') { fx.bubble({ x: x, y: p.y, z: z }, 0.02 + Math.random() * 0.05, [0, 0.4, 0]); return; }
    const o = { heart: [TEX.heart, 0.2, 0.6], note: [TEX.note, 0.22, 0.6], star: [TEX.gold, 0.18, 0.4], fly: [TEX.fly, 0.22, 0.25], leaf: [TEX.leaf, 0.2, -0.2], fire: [TEX.fire, 0.24, 0.9], coin: [TEX.coin, 0.18, 0.5], snow: [TEX.snow, 0.13, -0.25], north: [Math.random() < 0.3 ? TEX.north : TEX.star, 0.2, 0.45] }[k];
    spawn(o[0], x, p.y + (o[2] < 0 ? 0.7 : k === 'fire' ? -0.3 : 0) * g + Math.random() * 0.3, z, { vy: o[2], life: k === 'fire' ? 0.6 : 1.3, size: o[1] * (0.7 + Math.random() * 0.6), wob: 2.5 });
  }

  /* ============ pointer ============ */
  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  let ptr = null;
  function setRay(e) { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
  function hitDog(e) { if (!dog) return null; setRay(e); const hit = ray.intersectObjects(dog.hits, false); return hit.length ? hit[0].point.clone() : null; }
  /* what the finger carries: the ball, the biscuit, a plate of food. It gets move(x, y) and up(cancel) */
  const inHand = function (e, H, from) { return { id: e.pointerId, toy: true, hand: H, from: from || null, x: e.clientX, y: e.clientY, t: performance.now(), dist: 0, sp: 0, onDog: false }; };
  canvas.addEventListener('pointerdown', function (e) {
    initAudio(); if (mode === 'setup') { life.spinAvatar(); return; } if (mode === 'adopt' && !studioOn) { if (hitDog(e) && !dog.busy()) { dog.play(pick(['happy', 'paw', 'tilt']), 1.2); sfx.bark(1.5); } return; } if (mode !== 'game') return;
    if (adv.active()) { adv.down(e); return; } if (home.active()) { setRay(e); home.down(ray, e); return; } if (life.shopOpen() || studioOn) { if (hitDog(e) && !dog.busy()) dog.play('spin', 1); return; }
    if (ptr && (ptr.toy || ptr.carry)) return; /* one hand holds the ball, the other one waits */
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    if (!seq && !sleeping) { const H = treat.on() ? treat : toys; if (H.down(e.clientX, e.clientY)) { ptr = inHand(e, H); return; } }
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), lt: performance.now(), dist: 0, vx: 0, vy: 0, sp: 0, onDog: !!hitDog(e) }; if (ptr.onDog) guide.rest();
  });
  function onMove(e) {
    if (dog && home && !home.active()) { const r = canvas.getBoundingClientRect(); dog.lookX = clamp(((e.clientX - r.left) / r.width * 2 - 1) * 1.2, -1, 1); dog.lookY = clamp(-((e.clientY - r.top) / r.height * 2 - 1) - 0.1, -1, 1); }
    if (adv && adv.active()) { adv.moveP(e); return; }
    if (home && home.active()) { setRay(e); home.move(ray, e); return; }
    if (!ptr || mode !== 'game' || e.pointerId !== ptr.id) return; if (ptr.toy) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.hand.move(e.clientX, e.clientY); return; } const t = performance.now(), dtm = Math.max(4, t - ptr.lt), ex = e.clientX - ptr.x, ey = e.clientY - ptr.y, dd = Math.hypot(ex, ey), k = Math.min(1, dtm / 60);
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.lt = t; ptr.dist += dd; ptr.vx += (ex / dtm * 1000 - ptr.vx) * k; ptr.vy += (ey / dtm * 1000 - ptr.vy) * k; ptr.sp = Math.max(ptr.sp, Math.min(1400, dd / dtm * 1000));
    if (ptr.carry) { if (!ptr.onDog && hitDog(e)) ptr.onDog = true; return; }
    if (!ptr.onDog && ptr.dist > 14 && !(state.room === 'bath' && tool === 'shower') && !hitDog(e)) rig.want = clamp(rig.want - ex * 0.0038, -0.5, 0.5);
  }
  canvas.addEventListener('pointermove', onMove);
  function endPtr(e) {
    if (adv.active()) { adv.up(e); return; } if (home.active()) { home.up(e); return; }
    if (!ptr || e.pointerId !== ptr.id) return; const back = ptr.carry && lifted && (e.clientY > lifted.top || !$('#modal').hidden); if (ptr.toy) { const H = ptr.hand; ptr = null; if (back) lifted.back = true; H.up(e.type === 'pointercancel' || !!back, e.clientX, e.clientY); return; } const quick = ptr.dist < 14 && performance.now() - ptr.t < 450, p = ptr; ptr = null; fx.tool.drop();
    if (mode !== 'game' || !quick || e.type === 'pointercancel') return;
    for (let i = 0; i < bubbles.length; i++) {
      tmpV.copy(bubbles[i].m.position).project(camera); const r = canvas.getBoundingClientRect();
      if (Math.hypot((tmpV.x + 1) / 2 * r.width + r.left - e.clientX, (1 - tmpV.y) / 2 * r.height + r.top - e.clientY) < 56) { popBubble(i); return; }
    }
    setRay(e); if (!sleeping && !seq && (health.tap(ray.ray) || wild.tap(e.clientX, e.clientY))) return;
    if (p.onDog || toys.zone(e.clientX, e.clientY, ray)) { tapDog(e); return; }
    if (comp.tap(ray.ray) !== null) { comp.touch(!seq && !sleeping && /living|kitchen|park/.test(state.room) && ready()); return; }
    const thing = sleeping ? null : worlds.tap(ray.ray); if (thing) { touchThing(thing); return; }
    const g = new T.Vector3(); if (!WALK[state.room] || !ray.ray.intersectPlane(plane, g)) return;
    if (state.room === 'park' && toy !== 'walk') toys.throwTo(g.x, g.z); else walkTo(g.x, g.z);
  }
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);

  /* ============ out of the tray: pull a dish, a toy or a tool up and it comes along with the finger ============ */
  const trayEl = $('#tray'), ghost = $('#ghost'); let pull = null, noClick = 0;
  const ghostAt = function (x, y) { ghost.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; };
  trayEl.addEventListener('pointerdown', function (e) { const b = e.target.closest && e.target.closest('.item'); pull = b && b.lift && !ptr && !lifted && canPlay() ? { id: e.pointerId, b: b, x: e.clientX, y: e.clientY } : null; });
  /* the tray rolls sideways by itself. What left it belongs to the finger, so the browser may not take that touch back for a scroll */
  trayEl.addEventListener('touchmove', function (e) { if (!e.cancelable) return; const q = e.changedTouches[0], up = pull && q ? pull.y - q.clientY : 0; if (lifted || up > 5 && up > Math.abs(q.clientX - pull.x) * 0.8) e.preventDefault(); }, { passive: false });
  function liftUp(e) {
    const b = pull.b; pull = null; if (!b.isConnected || ptr || lifted || !canPlay() || !$('#modal').hidden) return; initAudio(); lifted = { b: b, top: trayEl.getBoundingClientRect().top - 4, hand: null, done: false, late: false, back: false };
    const H = b.lift(e.clientX, e.clientY); if (!H) { const late = lifted.late; lifted = null; if (late) buildTray(); return; }
    ptr = H === 'tool' ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() - 100, lt: performance.now(), dist: 40, vx: 0, vy: 0, sp: 0, onDog: false } : inHand(e, H); ptr.carry = true; lifted.hand = H; guide.rest(14); b.classList.add('gone');
    ghost.replaceChildren(b.firstChild.cloneNode(true)); ghost.className = 'on'; ghostAt(e.clientX, e.clientY); try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* the window listens too */ }
  }
  addEventListener('pointermove', function (e) {
    if (pull && e.pointerId === pull.id) { const dx = Math.abs(e.clientX - pull.x), dy = pull.y - e.clientY; if (dx > 36 && dx > dy * 1.3) pull = null; else if (dy > 22 && dy > dx * 0.7) liftUp(e); return; }
    if (ptr && ptr.carry && e.target !== canvas && e.pointerId === ptr.id) onMove(e);
  }, true);
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function (e) { if (pull && e.pointerId === pull.id) pull = null; if (ptr && ptr.carry && e.target !== canvas && e.pointerId === ptr.id) endPtr(e); }, true); });
  /* the finger that comes up is not a tap on the button where it started */
  addEventListener('click', function (e) { if (lifted || performance.now() < noClick) { e.stopPropagation(); e.preventDefault(); } }, true);
  function carryOn(dt) {
    const q = lifted; if (!q) return;
    if (!ptr || !ptr.carry) {
      const r = q.b.isConnected ? q.b.getBoundingClientRect() : null; lifted = null; noClick = performance.now() + 300; q.b.classList.remove('gone'); if (q.hand.end) q.hand.end(); if (q.hand.veil) q.hand.veil(false); if (q.back && r && r.width) { ghost.className = 'on back'; ghostAt(r.left + r.width / 2, r.top + r.height / 2 + 34); setTimeout(function () { if (!lifted) ghost.className = ''; }, 240); } else ghost.className = ''; if (q.late) buildTray(); return;
    }
    const H = ptr.hand, over = ptr.y > q.top - 30; ghost.classList.toggle('off', !(over || (H ? H.dish : !ptr.onDog && tool !== 'shower'))); ghostAt(ptr.x, ptr.y); if (H && H.veil) H.veil(over); if (H && H.tick) H.tick(dt);
  }

  /* ============ thought bubble ============ */
  let thinkT = 6, thinkRoom = null, thinkNeed = '', thinkTop = 0;
  function think(icon, room, need) { const el = $('#think'); el.replaceChildren(ic(icon)); el.dataset.need = need; thinkRoom = room; thinkNeed = need; el.hidden = false; thinkTop = $('.stats').getBoundingClientRect().bottom + el.offsetHeight + 12; thinkT = need === 'wish' ? 8 : 6; sfx.whine(pitch()); }
  function updateThink(dt) {
    const el = $('#think');
    if (mode !== 'game' || sleeping || seq || adv.active() || home.active() || life.shopOpen() || studioOn || ptr || treat.on()) { el.hidden = true; return; }
    thinkT -= dt;
    if (thinkT <= 0) {
      if (el.hidden) {
        /* it thinks of one thing at a time: the doctor, what is missing, or the food it dreams of today */
        const sk = cur().sick, low = sk ? null : lowNeed(), w = !sk && (!low || low === 'food') && (state.room === 'kitchen' || low === 'food' || Math.random() < 0.4) ? lab.wish(cur()) : null;
        if (sk && state.room !== 'vet') think('vet', 'vet', 'sick'); else if (w) { think('f_' + w, 'kitchen', 'wish'); if (!dog.busy()) dog.react('lick', 1, 1.4); }
        else if (low && NEED_ROOM[low] !== state.room) { think(STATS.filter(function (s) { return s[0] === low; })[0][1], NEED_ROOM[low], low); if (!dog.busy()) dog.play('tilt', 1); } else thinkT = 5;
      } else { el.hidden = true; thinkT = 8; }
    }
    if (!el.hidden) {
      dog.point('head', tmpV); tmpV.y += 0.5 * dog.growth; tmpV.x += (tall() ? 0.3 : 0.5) * dog.growth; tmpV.project(camera);
      /* never over the bars: when the head is that high, the cloud goes down on one side of it */ const y0 = (1 - tmpV.y) / 2 * view.h, y = Math.max(thinkTop, y0); el.style.left = clamp((tmpV.x + 1) / 2 * view.w + Math.min(70, (y - y0) * 0.8), 60, view.w - 60).toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px';
    }
  }
  $('#think').addEventListener('click', function () { initAudio(); $('#think').hidden = true; thinkT = 9; if (thinkRoom) { if (thinkNeed !== 'wish') snd.say(thinkNeed === 'sick' ? 'sick' : 'n_' + thinkNeed); const w = thinkNeed === 'wish' ? lab.wish(cur()) : null; if (w && state.room === 'kitchen') { feed(w); return; } if (thinkRoom !== state.room) enterRoom(thinkRoom); if (w) { hint('h_wish', { f: tr('f_' + w).toLowerCase() }); guide.rest(0.4); } } });

  /* ============ screens ============ */
  function show(id) { ['title', 'who', 'setup', 'adopt'].forEach(function (s) { $('#' + s).hidden = s !== id; }); $('#hud').hidden = id !== 'hud'; if (id !== 'hud') { $('#think').hidden = true; guide.hide(); } if (id !== 'setup') life.hideAvatar(); }
  function applyLang() {
    document.documentElement.lang = store.lang; const t = function (id, k) { UI.set($(id), tr(k)); };
    t('#tagline', 'tagline'); t('#playBtn', 'play'); t('#setupH', 'setupH'); $('#playerName').placeholder = tr('namePh'); t('#setupNext', 'next'); t('#adoptH', 'adoptH'); t('#adoptBtn', 'adopt'); t('#adoptBack', 'back'); t('#whoBack', 'back'); UI.set($('#customBtn'), '{i:palette}' + tr('studio')); UI.set($('#whoH'), window.VOICE.who[store.lang === 'es' ? 0 : 1]);
    [['#titleLang', 'globe'], ['#prevBreed', 'left'], ['#nextBreed', 'right'], ['#randName', 'dice']].forEach(function (q) { $(q[0]).textContent = ''; $(q[0]).append(ic(q[1])); });
    fullUI(); if (mode === 'adopt') showBreed(0); if (mode === 'game') { buildStats(); buildNav(); buildTray(); $('#hint').classList.add('off'); }
  }
  function toggleLang() { initAudio(); sfx.toggle(); store.lang = store.lang === 'es' ? 'en' : 'es'; applyLang(); save(); }

  function goTitle() {
    mode = 'title'; camLook = tall() ? 0.95 : 1.16; near = tall() ? 1 : 1.1; show('title'); setBg('park'); setLights('park'); resetWorld();
    const d = cur(); makeDog(d ? d.look : lookOf('golden'), d || null); dog.mood = 1; dog.autoIdle = true; dog.root.position.set(0, 0, 0); if (!d) { dog.setGrowth(1.0, 1.2); dog.setAccessory('neck', 'red'); } soundscape();
  }
  function goWho() {
    mode = 'who'; show('who'); snd.say('who', null, 0.3); camLook = 0.6; soundscape(); const box = $('#people'); box.textContent = '';
    store.profiles.forEach(function (p, i) { const ph = h('span', { class: 'ph' }); avatarPic(ph, p.player); const b = h('button', { class: 'person glass', style: 'animation-delay:' + i * 0.07 + 's', on: { click: function () { sfx.pop(); usePlayer(i); if (state.dogs.length) startGame(false); else goAdopt(); } } }, ph, h('b', { text: p.player.name }), h('small', { text: '{i:paw}' + p.dogs.length + '  {i:coin}' + p.coins })); box.append(b); });
    if (store.profiles.length < 8) box.append(h('button', { class: 'person glass new', on: { click: function () { sfx.pop(); newPlayer(); } } }, h('span', { class: 'ph', text: '+' }), h('b', { text: store.lang === 'es' ? 'Nuevo' : 'New' }), h('small', { text: store.lang === 'es' ? 'Crear jugador' : 'Create player' })));
  }
  function newPlayer() { window.Intro(G, function () { goSetup(null); }); }
  function goSetup(edit) { mode = 'setup'; resetWorld(); show('setup'); if (dog) dog.root.visible = false; setBg('sky'); setLights('magic'); near = 1; soundscape(); life.setup(edit, function (pl) { if (edit) { state.player = Object.assign(state.player, pl); save(); startGame(false); return; } const p = blank(); p.player = Object.assign({ created: Date.now() }, pl); p.coins = 50; store.profiles.push(p); usePlayer(store.profiles.length - 1); goAdopt(); }); }
  let breedIdx = 0, adoptLook = null;
  function goAdopt() {
    mode = 'adopt'; adoptLook = null; camLook = tall() ? 0.12 : 0.16; near = tall() ? 0.86 : 0.92; show('adopt'); setBg('shelter'); setLights('def'); resetWorld(); $('#adoptBack').hidden = !state.dogs.length; $('#dogName').value = ''; soundscape(); snd.say('adopt', null, 0.5);
    const dots = $('#breedDots'); dots.textContent = ''; BREED_KEYS.forEach(function () { dots.append(h('i')); });
    showBreed(0);
  }
  function showBreed(step) {
    breedIdx = (breedIdx + step + BREED_KEYS.length) % BREED_KEYS.length; const k = BREED_KEYS[breedIdx];
    if (dogKey !== k || step || !adoptLook) { adoptLook = lookOf(k); makeDog(adoptLook, null); dog.setGrowth(0.95, 1.22); dog.mood = 1; dog.autoIdle = true; dog.setAccessory('neck', 'red'); dog.root.position.set(0, 0, 0.3); dog.play('spin', 0.8); if (step) { sfx.swish(); after(0.3, function () { sfx.bark(1.5); }); } }
    $('#breedName').textContent = tr('b_' + k); $('#breedDesc').textContent = tr('d_' + k); $('#dogName').placeholder = tr('dogPh');
    document.querySelectorAll('#breedDots i').forEach(function (d, i) { d.classList.toggle('on', i === breedIdx); });
  }
  function startGame(first) {
    mode = 'game'; joyWas = -1; gone = {}; show('hud'); const d = cur(); makeDog(d.look, d); comp.build(); buildStats(); enterRoom(first ? 'living' : (state.room || 'living'), first ? 'mute' : true); resize(); if (!first) { life.hello(); after(0.9, greet); }
  }

  /* good morning, good evening: the game knows what time it is where the player lives */
  function greet() { if (mode !== 'game' || adv.active()) return; const p = clock.part, h = store.clock && store.clock !== 'auto' ? (p === 'night' ? 22 : 10) : new Date().getHours(), n = state.player ? state.player.name : ''; banner('{i:' + (p === 'night' ? 'moon' : 'sun') + '} ' + tr(p === 'night' ? 'gNight' : h < 12 ? 'gMorning' : 'gAfter', { p: n }), 2600, 'high'); }

  /* modal */
  let onClose = null;
  function openModal(cls, noX, closed) { const s = $('#sheet'); s.textContent = ''; s.className = 'card ' + (cls || ''); s.scrollTop = 0; $('#modal').hidden = false; $('#modal').dataset.lock = noX ? 1 : ''; onClose = closed || null; if (!noX) s.append(h('button', { class: 'round glass x', 'aria-label': store.lang === 'es' ? 'Cerrar' : 'Close', on: { click: function () { sfx.tap(); closeModal(); } } }, ic('close'))); return s; }
  function closeModal() { $('#modal').hidden = true; const f = onClose; onClose = null; guide.rest(); if (f) f(); }
  function certificate(d) {
    const s = openModal('', true); confetti(); sfx.level();
    s.append(h('h2', { text: tr('certH') }),
      h('div', { class: 'cert' }, h('p', { text: tr('certBy', { p: state.player.name }) }), h('div', { class: 'big', text: d.name }), h('p', { text: tr('b_' + d.breed) + ' · ' + new Date(d.born).toLocaleDateString(store.lang) }), h('p', { style: 'margin-top:10px', text: tr('certPromise') })),
      h('button', { class: 'btn', text: tr('ok'), on: { click: function () { closeModal(); sfx.happy(pitch()); dog.play('happy', 1.26); life.hello(true); } } }));
  }
  function kennel() {
    const s = openModal(), list = h('div', { class: 'doglist' });
    state.dogs.forEach(function (d, i) {
      const face = h('span', { class: 'face' }); portrait(d.look, d.acc, function (u) { face.style.background = 'url(' + u + ') center/108%, radial-gradient(circle at 50% 30%,#bfe8ff,#c7a4ff 80%)'; });
      list.append(h('button', { class: 'dogcard' + (i === state.cur ? ' on' : ''), on: { click: function () { state.cur = i; closeModal(); sfx.bark(pitch()); startGame(false); } } }, face, h('b', { text: d.name }), h('small', { text: tr('b_' + d.breed) }), h('small', { text: tr('lvl') + ' ' + d.level + ' · ' + tr('st_' + stageOf(d.level)) })));
    });
    s.append(h('h2', { text: tr('myDogs') }), list); if (state.dogs.length < 8) s.append(h('button', { class: 'btn', text: '{i:paw}' + tr('adoptMore'), on: { click: function () { closeModal(); goAdopt(); } } }));
  }
  function profile() {
    const s = openModal(), p = state.player, days = Math.max(1, Math.ceil((Date.now() - p.created) / 864e5)), ph = h('span', { class: 'ph', style: 'width:150px;height:150px;border-radius:50%;background:radial-gradient(circle at 50% 30%,#bfe8ff,#c7a4ff 75%);display:grid;place-items:center;overflow:hidden;flex:none' }); avatarPic(ph, p); ph.firstChild.style.width = ph.firstChild.style.height = '146px';
    const tot = function (k) { return state.dogs.reduce(function (a, x) { return a + (x.n[k] || 0); }, 0); }, facts = h('div', { class: 'facts' });
    [['days', days], ['meals', tot('meals')], ['baths', tot('baths')], ['tricks', tot('tricks')], ['fetches', tot('fetches')], ['pets', tot('pets')]].forEach(function (f) { facts.append(h('div', {}, h('b', { text: String(f[1]) }), tr(f[0]))); });
    s.append(ph, h('h2', { text: p.name }), facts, h('div', { class: 'rowbtns' }, h('button', { class: 'btn sun small', text: '{i:pencil}' + (store.lang === 'es' ? 'Cambiar personaje' : 'Edit character'), on: { click: function () { closeModal(); goSetup(p); } } }), h('button', { class: 'btn small', text: '{i:friends}' + (store.lang === 'es' ? 'Otro jugador' : 'Switch player'), on: { click: function () { closeModal(); save(); goWho(); } } })));
  }
  /* full screen: one tap in the title or beside the settings. Those two buttons are only there where the device offers it, the settings always answer */
  function fullUI(on, mine) {
    const o = Full.on(); ['#titleFull', '#fullBtn'].forEach(function (q) { const b = $(q); b.hidden = !Full.can(); b.classList.toggle('back', on === false && !mine); b.setAttribute('aria-label', o ? 'Salir de pantalla completa / Exit full screen' : 'Pantalla completa / Full screen'); UI.set(b, o ? '{i:small}' : '{i:full}').firstChild.className = 'e pic'; });
    if ($('#setFull') && !$('#modal').hidden) settings();
  }
  function goFull() { initAudio(); sfx.toggle(); Full.toggle(fullHelp); }
  function fullHelp() {
    const s = openModal('', true), es = store.lang === 'es', w = {
      phone: [['En iPhone, Safari no deja que un juego web ocupe toda la pantalla.', 'Para verlo más grande, toca el menú en la barra de Safari y elige “Ocultar barra de herramientas”.'], ['On iPhone, Safari does not let a web game fill the whole screen.', 'To see it bigger, open the menu in the Safari bar and choose “Hide Toolbar”.']],
      app: [['Esta app no deja que el juego ocupe toda la pantalla.', 'En el iPad, Safari sí lo permite. Ojo: allá la partida empieza de cero, porque cada app guarda la suya.'], ['This app does not let the game fill the whole screen.', 'On iPad, Safari does. The game starts from zero there, because each app keeps its own.']],
      page: [['Este navegador no dejó que el juego ocupe toda la pantalla.', 'Abre el link en su propia pestaña y prueba otra vez.'], ['This browser did not let the game fill the whole screen.', 'Open the link in its own tab and try again.']]
    }[Full.where][es ? 0 : 1];
    s.append(h('h2', { text: es ? 'Pantalla completa' : 'Full screen' }), h('p', { text: w[0] }), h('p', { text: w[1] }), h('button', { class: 'btn', text: tr('ok'), on: { click: function () { sfx.tap(); closeModal(); } } }));
  }
  function settings() {
    const s = openModal(), es = store.lang === 'es'; s.append(h('h2', { text: es ? 'Ajustes' : 'Settings' })); const row = function (i, t, on, f, v) { const b = h('button', { class: 'setrow' + (on ? ' on' : ''), on: { click: f } }, ic(i), t); b.append(v ? h('span', { class: 'v', text: v }) : on === null ? '' : h('span', { class: 'sw' })); s.append(b); };
    row('globe', es ? 'Idioma' : 'Language', null, function () { toggleLang(); settings(); }, es ? 'Español' : 'English');
    row(store.sound ? 'sound' : 'mute', es ? 'Sonido y música' : 'Sound and music', store.sound, function () { setSound(!store.sound); sfx.toggle(); settings(); });
    row('bark', es ? 'Voz de la narradora' : 'Narrator voice', store.voice, function () { store.voice = !store.voice; sfx.toggle(); if (!store.voice) snd.hush(); else snd.say('p1'); save(); settings(); });
    { const m = store.clock || 'auto', T3 = { auto: ['Automática', 'Automatic'], day: ['Siempre de día', 'Always day'], night: ['Siempre de noche', 'Always night'] }; row(m === 'night' ? 'moon' : 'sun', es ? 'Hora del juego' : 'Time of day', null, function () { store.clock = { auto: 'day', day: 'night', night: 'auto' }[m]; sfx.toggle(); readClock(); soundscape(); save(); settings(); }, T3[m][es ? 0 : 1]); }
    row(Full.on() ? 'small' : 'full', es ? 'Pantalla completa' : 'Full screen', Full.can() ? Full.on() : null, goFull, Full.can() ? '' : es ? 'Ver cómo' : 'See how'); s.lastChild.id = 'setFull';
    row('dog', tr('myDogs'), null, kennel); row('friends', es ? 'Cambiar de jugador' : 'Switch player', null, function () { closeModal(); save(); goWho(); });
    row('northstar', es ? 'Ver la historia otra vez' : 'Watch the story again', null, function () { closeModal(); window.Intro(G, function () { startGame(false); }); });
    const ask = h('button', { class: 'btn ghost small', text: es ? 'Borrar este perfil' : 'Erase this profile', on: { click: function () { const r = h('div', { class: 'rowbtns' }, h('p', { style: 'width:100%', text: es ? '¿Seguro? Se borran {p} y sus perritos.'.replace('{p}', state.player.name) : 'Are you sure? This erases {p} and their puppies.'.replace('{p}', state.player.name) }), h('button', { class: 'btn small', text: tr('no'), on: { click: settings } }), h('button', { class: 'btn ghost small', text: tr('yes'), on: { click: function () { store.profiles.splice(store.who, 1); store.who = 0; state = store.profiles[0] || blank(); save(); closeModal(); goTitle(); } } })); ask.replaceWith(r); r.scrollIntoView({ behavior: 'smooth' }); } } }); s.append(ask);
  }

  /* ============ design studio ============ */
  const OPT = { pattern: ['solid', 'spots', 'patches', 'saddle', 'tiger', 'galaxy', 'rainbow'], marks: ['none', 'soft', 'full', 'belly', 'mask', 'boxer'], ears: ['floppy', 'long', 'pointy', 'button'], tail: ['plume', 'long', 'curl', 'pom', 'nub'] };
  const ON = { solid: ['Liso', 'Solid'], spots: ['Manchas', 'Spots'], patches: ['Parches', 'Patches'], saddle: ['Lomo', 'Saddle'], tiger: ['Tigre', 'Tiger'], galaxy: ['Galaxia', 'Galaxy'], rainbow: ['Arcoíris', 'Rainbow'], none: ['Nada', 'None'], soft: ['Suave', 'Soft'], full: ['Cara y patas', 'Face and paws'], belly: ['Pancita', 'Belly'], mask: ['Antifaz', 'Mask'], boxer: ['Bóxer', 'Boxer'], floppy: ['Caídas', 'Floppy'], pointy: ['Puntiagudas', 'Pointy'], button: ['Dobladas', 'Folded'], plume: ['Pluma', 'Plume'], curl: ['Rosquilla', 'Donut'], pom: ['Pompón', 'Pompom'], nub: ['Cortita', 'Stubby'] };
  const longN = { ears: ['Larguísimas', 'Extra long'], tail: ['Larga', 'Long'] };
  const COATS = ['#dd9238', '#b8642a', '#7a4526', '#3a2620', '#26252b', '#7d8694', '#c9ced8', '#fbfaf8', '#f7d9a2', '#f2a6c4', '#ff5c8d', '#e23b3b', '#ff9a2e', '#ffd84a', '#7ed957', '#2fb38a', '#4fc6e8', '#3d7df0', '#8a6bf2', '#c77dff'];
  const EYES = ['#5a3216', '#2a1810', '#b8742a', '#3f9b4a', '#3fb4ff', '#1b5fd0', '#8a4df0', '#ff5cb0', '#e8b81a', '#e0402a'];
  const RANGE = [['leg', 0.16, 0.5, 'Patas', 'Legs'], ['chub', 0.85, 1.35, 'Gordito', 'Chubby'], ['snout', 0.05, 0.75, 'Hocico', 'Snout'], ['earSize', 0.7, 1.4, 'Orejas', 'Ears'], ['fur', 0.1, 1.1, 'Pelito', 'Fluff'], ['curl', 0, 1, 'Rizos', 'Curls'], ['jowl', 0, 1, 'Cachetes', 'Jowls']];
  let stTab = 'magic';
  function L2(a) { return store.lang === 'es' ? a[0] : a[1]; }
  function studio(look, onDone) {
    const box = $('#studio'), body = h('div', { class: 'body scroll stbody' }); box.textContent = ''; box.hidden = false; $('#hud').classList.add('dim'); if (mode === 'adopt') $('#adopt').hidden = true; const was = [camLook, near]; let timer = 0; sideView(true); studioOn = true; guide.hide();
    const apply = function (soon) { clearTimeout(timer); timer = setTimeout(function () { dog.setLook(Object.assign({}, look)); if (!dog.busy()) dog.play(pick(['tilt', 'shake', 'happy']), 0.84); burst(TEX.star, dog.point('body', tmpV), 6, { size: 0.25 }); }, soon ? 0 : 140); };
    const sw = function (key, list, label) { const r = h('div', { class: 'swatches' }); list.forEach(function (c) { r.append(h('button', { class: look[key] === c ? 'on' : '', type: 'button', 'aria-label': c, style: 'background:' + c, on: { click: function () { look[key] = c; sfx.tap(); apply(true); draw(); } } })); }); body.append(h('h3', { text: label }), r); };
    const chips = function (key, label) { const r = h('div', { class: 'chips' }); OPT[key].forEach(function (o) { r.append(h('button', { class: look[key] === o ? 'on' : '', text: L2(o === 'long' ? longN[key] : ON[o]), on: { click: function () { look[key] = o; sfx.tap(); apply(true); draw(); } } })); }); body.append(h('h3', { text: label }), r); };
    const T3 = { magic: ['{i:sparkle}Ideas', '{i:sparkle}Ideas'], color: ['{i:palette}Color', '{i:palette}Color'], shape: ['{i:ruler}Forma', '{i:ruler}Shape'] };
    const tabsEl = h('div', { class: 'hubtabs' });
    function draw() {
      const top = body.scrollTop; body.textContent = ''; tabsEl.textContent = ''; for (const k in T3) tabsEl.append(h('button', { class: k === stTab ? 'on' : '', text: L2(T3[k]), on: { click: function () { stTab = k; sfx.tap(); draw(); body.scrollTop = 0; } } }));
      if (stTab === 'color') { sw('main', COATS, L2(['Pelo principal', 'Main coat'])); sw('sec', COATS, L2(['Pancita y patas', 'Belly and paws'])); sw('acc', COATS, L2(['Orejas y manchas', 'Ears and spots'])); sw('eye', EYES, L2(['Ojos', 'Eyes'])); chips('pattern', L2(['Diseño', 'Pattern'])); chips('marks', L2(['Marcas', 'Markings'])); }
      if (stTab === 'shape') { chips('ears', L2(['Orejas', 'Ears'])); chips('tail', L2(['Cola', 'Tail'])); RANGE.forEach(function (q) { const i = h('input', { type: 'range', id: 'rg_' + q[0], min: q[1], max: q[2], step: 0.01, value: look[q[0]], 'aria-label': L2([q[3], q[4]]) }); i.addEventListener('input', function () { look[q[0]] = +i.value; apply(); }); body.append(h('label', { class: 'slider' }, h('b', { text: L2([q[3], q[4]]) }), i)); }); }
      if (stTab === 'magic') {
        const g = h('div', { class: 'ideas' }); window.IDEAS.forEach(function (q) { g.append(h('button', { class: 'tile', type: 'button', on: { click: function () { Object.assign(look, q[1]); sfx.magic(); apply(true); } } }, ic('idea_' + q[0]))); });
        g.append(h('button', { class: 'btn', type: 'button', text: '{i:dice}' + tr('surprise'), on: { click: function () { look.main = pick(COATS); look.sec = pick(COATS); look.acc = pick(COATS); look.eye = pick(EYES); for (const k in OPT) look[k] = pick(OPT[k]); RANGE.forEach(function (q) { look[q[0]] = q[1] + Math.random() * (q[2] - q[1]); }); look.curl = Math.random() < 0.25 ? 1 : 0; sfx.sparkle(); apply(true); } } }), h('button', { class: 'btn ghost', type: 'button', text: '{i:undo}' + tr('original'), on: { click: function () { Object.assign(look, LOOKS[look.breed]); sfx.pop(); apply(true); } } })); body.append(g);
      }
      body.scrollTop = top;
    }
    draw();
    closeStudio = function (quiet) { closeStudio = function () {}; box.hidden = true; $('#hud').classList.remove('dim'); studioOn = false; comp.aside(false); camSide = 0; camLook = was[0]; near = was[1]; clearTimeout(timer); dog.setLook(Object.assign({}, look)); fx.foam.attach(dog); if (quiet) return; if (mode === 'adopt') $('#adopt').hidden = false; sfx.win(); if (!dog.busy()) dog.play('spin', 1); onDone(); };
    box.append(tabsEl, body, h('button', { class: 'btn', text: '{i:check}' + tr('ready'), on: { click: function () { closeStudio(); } } }));
  }
  let closeStudio = function () {};
  /* leaves room for a panel: on the right when the screen is wide, below when it is tall */
  function sideView(on) { comp.aside(on); if (!on) { camSide = 0; if (mode === 'game') frameRoom(); return; } near = tall() ? 0.9 : 0.86; camLook = tall() ? -0.45 : 0.72; camSide = tall() ? 0 : 0.82; }

  /* ============ portraits: photos of any dog, one per frame at most ============ */
  const photos = {}, photoQ = [], photoRT = {};
  function photoOf(k, job, cb) { if (photos[k]) { cb(photos[k]); return; } const w = photoQ.filter(function (q) { return q.k === k; })[0]; if (w) w.cb.push(cb); else photoQ.push(Object.assign({ k: k, cb: [cb] }, job)); }
  function portrait(look, acc, cb) { photoOf('p:' + JSON.stringify([look, acc && [acc.head, acc.eyes, acc.neck, acc.back, acc.body]]), { look: look, acc: acc || {} }, cb); }
  let model = null, modelKey = '', studioSet = null;
  function takePhoto() {
    const q = photoQ.shift(); if (!q) return; const N = q.n || (q.look && !q.pose ? 256 : 160);
    if (!studioSet) { const sc = new T.Scene(), c = new T.PerspectiveCamera(24, 1, 0.1, 40); sc.environment = scene.environment; sc.add(new T.HemisphereLight(0xffffff, 0xb89080, 0.38)); const l = new T.DirectionalLight(0xfff0dc, 0.72); l.position.set(2, 4, 5); sc.add(l); { const w = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); w.needsUpdate = true; l.castShadow = true; l.shadow.autoUpdate = false; l.shadow.map = { texture: w, dispose: function () {} }; } /* a blank shadow: with the same kind of lights as the rooms, the shaders are built once */ const r2 = new T.DirectionalLight(0xffd0ee, 0.35); r2.position.set(-4, 3, -4); sc.add(r2); studioSet = { sc: sc, c: c }; }
    const sc = studioSet.sc, c = studioSet.c; let obj;
    if (q.look) {
      const mk = JSON.stringify(q.look); if (mk !== modelKey) { if (model) model.dispose(); model = new Dog(q.look, { shells: 8, cell: 0.03 }); modelKey = mk; model.mood = 0.9; model.setGrowth(1, 1.18); }
      const p = model; obj = p.root; SLOTS.forEach(function (s) { p.setAccessory(s, q.acc[s] || null); }); sc.add(obj); p.still(); p.yaw = p.targetYaw = q.pose ? 0.7 : 0.32; const dur = { flip: 1.3, roll: 2.7, spin: 1.2, bark: 1 }[q.pose] || 3, at = { flip: 0.6, roll: 1.25, spin: 0.56, bark: 0.1, playdead: 1.4, happy: 0.62 }[q.pose] || 0.9; p.t = 10; p.play(q.pose || 'idle', q.pose ? dur : 0); p.actionStart = 10 - at; p.blink = 2; for (let i = 0; i < 40; i++) { p.t = 10; p.update(0.0001 + (i ? 0 : 0.02)); for (const k in p.P) p.S[k] = k === 'eye' && q.pose !== 'playdead' ? 1 : p.P[k]; if (i > 2) break; } p.t = 10; p.update(0.0001); p.blobs.forEach(function (b) { b.visible = false; });
      if (q.pose) { const y = q.pose === 'flip' ? 1.35 : q.pose === 'dance' ? 0.72 : 0.55; c.position.set(0, y + 0.6, 7.2); c.lookAt(0, y, 0); } else { const hy = p.A.hy; c.position.set(0.1, hy + 0.12, 3.7); c.lookAt(0.12, hy + 0.02, 0.3); }
    } else {
      obj = q.make(); const w = new T.Group(); w.add(obj); w.rotation.y = q.flat ? 0 : -0.45; sc.add(w); w.updateMatrixWorld(true); const bs = new T.Box3().setFromObject(w), ce = bs.getCenter(new T.Vector3()), sz = q.frame || bs.getSize(new T.Vector3()).length(); if (q.frame) ce.set(0, 0.12 + (q.lift || 0), 0); const D = sz * 1.42 + 0.05; c.position.set(ce.x, ce.y + Math.sin(q.tilt) * D * 1.4, ce.z + Math.cos(q.tilt) * D * 1.4); c.lookAt(ce); obj = w;
    }
    const rt = photoRT[N] || (photoRT[N] = new T.WebGLRenderTarget(N * 2, N * 2)); rt.texture.encoding = T.sRGBEncoding; const W = N * 2; c.updateProjectionMatrix(); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); Dog.furMode.value = 0; renderer.clear(); renderer.render(sc, c); Dog.furMode.value = 1; renderer.setClearColor(0x2a1440, 1); const buf = new Uint8Array(W * W * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, W, buf); renderer.setRenderTarget(null); sc.remove(obj); if (!q.look) window.Fast.free(obj);
    const cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'), im = x.createImageData(W, W); for (let y = 0; y < W; y++) im.data.set(buf.subarray((W - 1 - y) * W * 4, (W - y) * W * 4), y * W * 4); x.putImageData(im, 0, 0);
    let x0 = 0, y0 = 0, side = W;
    if (!q.look || q.pose) { let a = W, b = W, c1 = 0, d1 = 0; for (let y = 0; y < W; y += 2) for (let xx = 0; xx < W; xx += 2) if (im.data[(y * W + xx) * 4 + 3] > 40) { if (xx < a) a = xx; if (xx > c1) c1 = xx; if (y < b) b = y; if (y > d1) d1 = y; } if (c1 > a) { side = Math.max(c1 - a, d1 - b) + 12; x0 = (a + c1) / 2 - side / 2; y0 = (b + d1) / 2 - side / 2; } }
    const o = document.createElement('canvas'); o.width = o.height = N; const ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(cv, x0, y0, side, side, 0, 0, N, N); const u = o.toDataURL('image/png'); photos[q.k] = u; q.cb.forEach(function (f) { f(u); });
  }

  /* ============ toolbox for adventures.js ============ */
  function starGeo(r) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const k = i % 2 ? r * 0.5 : r, a = Math.PI / 2 + i * Math.PI / 5; if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k); else s.moveTo(Math.cos(a) * k, Math.sin(a) * k); } const g = new T.ExtrudeGeometry(s, { depth: r * 0.25, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 2 }); g.translate(0, 0, -r * 0.12); return g; }
  const MUS = { race: 'm_play', battle: 'm_battle', home: 'm_home' };
  const G = {
    L: function (a, b) { return store.lang === 'es' ? a : b; }, tr: tr, h: h, ic: ic, UI: UI, $: $, scene: scene, camera: camera, canvas: canvas, after: after, sfx: sfx, snd: snd, fx: fx, meal: meal, dine: dine, sizeUp: sizeUp, worlds: worlds, rig: rig, props: props, TEX: TEX, SLOTS: SLOTS, XMAS: XMAS,
    banner: banner, confetti: confetti, add: add, gainXp: gainXp, save: save, closeModal: closeModal, modal: openModal, portrait: portrait, photoOf: photoOf, avatarPic: avatarPic, starGeo: starGeo, tex: UI.tex, options: OPT, spawn: spawn, burst3: burst, hint: hint, guide: guide, wear: wear, celebrate: celebrate, pitch: pitch, tall: tall, sideView: sideView, setLights: setLights, setBg: setBg, resetWorld: resetWorld, applyLook: applyLook, go: go, enterRoom: enterRoom, refreshHud: refreshHud, soundscape: soundscape, poseIcon: poseIcon, playName: function () { return state.player.name; },
    state: function () { return state; }, store: function () { return store; }, mode: function () { return mode; }, dog: function () { return dog; }, cur: cur, friends: function () { return state.friends; }, growthFor: function (l) { return STAGES[stageOf(l)].scale; }, stage: function () { return STAGES[stageOf(cur().level)]; }, shoot: function (n, l) { near = n; if (l !== undefined) camLook = l; }, frameRoom: frameRoom, fit: fit, shake: function (v) { shakeT = v; }, setFree: function (f) { free = f; }, busy: function (v) { seq = v; }, ready: ready, things: things, land: land, unhint: function () { $('#hint').classList.add('off'); }, dustC: DUST, mood: mood, night: function () { return clock.night; }, canPlay: canPlay, thrown: function () { if (++throws > 3) health.maybe('thorn', 0.07); }, showHud: show, hideDogs: function (v) { if (dog) dog.root.visible = !v; }, makeDog: makeDog, lookOf: lookOf, setMode: function (m) { mode = m; }, time: function () { return now; },
    earn: function (n, at) { life.earn(n, at); }, did: function (e, n) { life.did(e, n); }, say: function (k, d) { snd.say(k, null, d); }, first: function (k) { if (state.seen[k]) return false; state.seen[k] = 1; return true; },
    music: function (m) { if (!m || m === 'home') { if (!adv || !adv.active()) soundscape(); else snd.music('m_shop'); } else { snd.music(MUS[m] || m); snd.place(''); } },
    boneMesh: function (c) { const g = props.bone.clone(); g.visible = true; g.traverse(function (o) { if (o.isMesh) o.material = M(c, 0.4); }); return g; },
    burst: function (k, p, n, o) { burst(TEX[k], p, Math.round(n), o); }, dust: function (p) { fx.puff({ x: p.x, y: p.y + 0.06, z: p.z - 0.1 }, { v: [R1(-0.4, 0.4), 0.35, -0.6], s: 0.17, a: 0.42, life: 0.5, c: DUST }); }, wind: function (d, v) { d.U.uWind.value.z = -Math.min(0.75, v * 0.05); },
    bark: function (d) { sfx.bark(d === dog ? pitch() : 0.9); }, dirty: function () { const s = cur().stats; s.clean = Math.max(20, s.clean - 6); dog.setDirt(clamp((70 - s.clean) / 50, 0, 1)); },
    spawnDog: function (r, g) { const d = new Dog(r.look, { shells: 12 }); d.setQuality(quality); d.setGrowth(g, 1.14); for (const s in r.acc) if (ACC[s] && (!r.acc[s] || ACC[s][r.acc[s]])) d.setAccessory(s, r.acc[s]); d.mood = 0.9; d.auraId = r.acc.aura; return d; },
    enterAdventure: function (bg, lights) { snd.hush(); resetWorld(); $('#hud').hidden = true; $('#think').hidden = true; setBg(bg); rig.x = rig.z = 0; near = nearNow = 1; setLights(lights); applyLook(cur()); },
    home: function () { show('hud'); enterRoom(state.room, true); resize(); },
  };
  G.buildNav = buildNav; G.buildTray = buildTray; G.play = play; G.playing = function () { return home.active() || seq; }; G.mad = function (k, t, f) { home.mad(k, t, f); };
  comp = G.comp = window.Companion(G); lab = G.lab = window.Lab(G); health = G.health = window.Health(G);
  life = window.Life(G); home = window.HomeGames(G); adv = window.Adventures(G); toys = G.toys = window.Toys(G); wild = G.wild = window.Wild(G); treat = G.treat = window.Treat(G);

  /* wiring */
  $('#customBtn').addEventListener('click', function () { initAudio(); sfx.pop(); studio(adoptLook, function () {}); });
  $('#playBtn').addEventListener('click', function () { initAudio(); sfx.star(); sfx.pop(); if (!store.profiles.length) newPlayer(); else goWho(); });
  $('#whoBack').addEventListener('click', function () { sfx.tap(); goTitle(); });
  $('#titleLang').addEventListener('click', toggleLang); $('#titleSound').addEventListener('click', function () { initAudio(); setSound(!store.sound); });
  $('#titleFull').addEventListener('click', goFull); $('#fullBtn').addEventListener('click', goFull); Full.watch(fullUI);
  $('#gearBtn').addEventListener('click', function () { initAudio(); sfx.tap(); settings(); }); $('#coinBtn').addEventListener('click', function () { initAudio(); if (!home.active()) life.openShop(); }); $('#joyGift').addEventListener('click', function () { initAudio(); if (!home.active()) takeJoy(); });
  $('#setupForm').addEventListener('submit', function (e) { e.preventDefault(); initAudio(); life.submitAvatar(); });
  $('#prevBreed').addEventListener('click', function () { initAudio(); showBreed(-1); }); $('#nextBreed').addEventListener('click', function () { initAudio(); showBreed(1); });
  $('#randName').addEventListener('click', function () { sfx.tap(); $('#dogName').value = pick(tr('names')); });
  $('#adoptBack').addEventListener('click', function () { sfx.tap(); startGame(false); });
  $('#adoptForm').addEventListener('submit', function (e) {
    e.preventDefault(); initAudio(); const n = $('#dogName').value.trim().slice(0, 12) || pick(tr('names')); $('#dogName').blur();
    const d = newDog(BREED_KEYS[breedIdx], n); d.look = Object.assign({}, adoptLook); upgrade(d); state.dogs.push(d); state.cur = state.dogs.length - 1; save(); startGame(true); certificate(d);
  });
  $('#playerChip').addEventListener('click', function () { initAudio(); if (home.active()) return; sfx.tap(); profile(); });
  $('#dogChip').addEventListener('click', function () { initAudio(); if (home.active()) return; sfx.tap(); kennel(); });
  $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal' && !$('#modal').dataset.lock) closeModal(); });
  document.addEventListener('keydown', function (e) { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (adv.active() && $('#modal').hidden && adv.key(e)) { e.preventDefault(); return; } if (e.key === 'Escape' && !$('#modal').hidden && !$('#modal').dataset.lock) closeModal(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && state.player) save(); snd.pause(document.hidden); });
  window.addEventListener('pagehide', function () { if (state.player) save(); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  /* ============ loop ============ */
  let handsOn = false, last = performance.now(), tick = 0, zz = 0, frameN = 0; const modalEl = $('#modal');
  function frame(tm) {
    requestAnimationFrame(frame);
    const raw = Math.max(0, tm - last) / 1000, dt = Math.min(0.05, raw); last = tm; now += dt; /* a busy start can hand over a frame that is older than the clock: time never goes backwards */
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i] && timers[i].at <= now) { const f = timers[i].fn; timers.splice(i, 1); f(); }
    if (dog) { if (mode === 'game' && cur()) dog.mood = mood(); if (dog.root.visible) dog.update(dt); }
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.m.position.y += b.vy * dt; b.m.position.x += Math.sin(now * 1.5 + b.ph) * 0.25 * dt; const w = 1 + Math.sin(now * 5 + b.ph) * 0.05; b.m.scale.set(b.r * w, b.r / w, b.r); if (b.m.position.y > 3.6) { scene.remove(b.m); bubbles.splice(i, 1); } }
    if (props.tub.visible) { props.duck.position.y = 0.42 + Math.sin(now * 2) * 0.02; props.duck.rotation.z = Math.sin(now * 1.6) * 0.12; }
    if (falling) { const f = falling, k = Math.max(0, 1 - (f.t += dt) / f.T); f.v -= 12 * dt; f.m.position.set(f.x * k, f.m.position.y + f.v * dt, f.z * k); f.m.rotation.y += dt * 2; if (f.m.position.y <= 0) { f.m.position.y = 0; f.hit(f.n === 0); f.n++; if (f.n > 2) { falling = null; } else f.v = [2.4, 1.1][f.n - 1]; } }
    if (eater) eater.step(dt);
    if (meal.rattle) { bowlW = Math.max(bowlW, meal.rattle); meal.rattle = 0; }
    if (bowlW > 0.01) { bowlW *= Math.exp(-dt * 5); props.bowl.rotation.set(Math.sin(now * 31) * 0.11 * bowlW, 0, Math.cos(now * 27) * 0.12 * bowlW); }
    if (popping) { const u = popping.userData; u.pop += dt * 2.6; const k = u.pop >= 1 ? 1 : 1 + Math.sin(u.pop * 13) * Math.exp(-u.pop * 4) * 0.45 - Math.exp(-u.pop * 12) * 0.9; popping.children.forEach(function (c) { c.scale.setScalar(k); }); if (u.pop >= 1) popping = null; }
    if (mode === 'game' && cur() && !adv.active()) {
      const d = cur(), s = d.stats;
      if (sleeping) { const e0 = s.energy; s.energy = Math.min(100, s.energy + dt * 6); zz -= dt; if (zz <= 0) { zz = 1.9; const p = dog.point('head', tmpV); spawn(TEX.zzz, p.x + 0.3, p.y + 0.3, p.z, { vx: 0.2, vy: 0.4, life: 2, size: 0.3, grow: 0.6, wob: 2 }); sfx.snore(); } if (e0 < 100 && s.energy >= 100) { gainXp(4); life.earn(5, dog); life.did('sleep'); after(0.8, function () { if (sleeping) toggleSleep(); }); } }
      tick += dt; dog.sleepy = clock.night;
      if (tick >= 1) {
        tick = 0; const dec = function (k, v) { if (s[k] > 20) s[k] = Math.max(20, s[k] - v); };
        dec('food', 0.07); dec('fun', 0.06); dec('clean', 0.035); dec('love', 0.04); if (!sleeping) dec('energy', clock.night > 0.5 ? 0.06 : 0.04); if (d.brush > 15) d.brush -= 0.05;
        if (state.room !== 'bath') dog.setDirt(clamp((70 - s.clean) / 50, 0, 1));
        dog.setMess(clamp((70 - d.brush) / 50, 0, 1)); if (Math.floor(now) % 6 === 0) save();
      }
      if (!home.active() && (frameN & 7) === 0) refreshHud(); updateThink(dt); aura(dt, dog, dog.acc.aura);
    }
    { carryOn(dt); const b = mode === 'game' && (seq || treat.shows() || !!ptr && (ptr.onDog || !!ptr.toy || !!ptr.carry)); if (b !== handsOn) { handsOn = b; $('#hud').classList.toggle('hands', b); } } useTool(dt); guide.update(dt); home.update(dt); life.update(dt); { const open1 = !studioOn && !adv.active() && !home.active() && !life.shopOpen(), calm = mode === 'game' && !seq && !ptr && !sleeping && open1 && modalEl.hidden; if (mode === 'game') { comp.update(dt, calm && !treat.on()); health.update(dt, calm); const held = !!ptr && ptr.hand === toys; toys.update(dt, { calm: calm, free: open1, held: held }); treat.update(dt, { calm: calm, free: open1, held: !!ptr && ptr.hand === treat }); wild.update(dt, { calm: calm, held: held, open: open1 && modalEl.hidden }); } } if (mode !== 'boot') ambient(dt);
    fx.update(dt); meal.update(dt); updateParts(dt);
    if (adv.active()) { adv.update(dt); if (dog && dog.root.visible) aura(dt, dog, dog.acc.aura); }
    else { if (mode === 'game' && !home.active()) wander(dt); placeCam(dt); }
    if ((clock.t += dt) > 15) { clock.t = 0; const p = clock.part; readClock(); if (p !== clock.part && mode === 'game' && !adv.active() && !home.active()) { greet(); soundscape(); } } worlds.update(dt, now, camera); if (decor && decor.visible) decorTick(now);
    /* behind a menu the scene is blurred and dark: a quarter of the frames is enough there, and the device rests */
    const veil = !modalEl.hidden && mode === 'game'; if (veil || photoQ.length) pace.rest(0.4); else pace.tick(raw * 1000);
    if (photoQ.length && (frameN++ % 3) === 0) takePhoto(); else frameN++;
    if (veil && frameN & 3) return;
    if (post) post.render(scene, camera, dt, lens()); else renderer.render(scene, camera);
  }

  /* ============ boot ============ */
  function start(hot) {
    load(hot); readClock(true); pace.start(); applyLang(); setSound(store.sound); goTitle();
    requestAnimationFrame(frame);
    const off = function () { const l = $('#loading'); if (!l) return; l.style.opacity = 0; setTimeout(function () { l.remove(); }, 500); }; worlds.now().ready.then(function () { requestAnimationFrame(function () { requestAnimationFrame(off); }); });
    /* fetch the baked light early, then build the room the player will see first */
    setTimeout(function () { worlds.prefetch(['living', 'shelter', 'kitchen', 'bath', 'bedroom', 'salon', 'sky', 'beach', 'camp', 'arena', 'clinic']); setTimeout(function () { worlds.build(state.dogs.length ? ({ park: state.place }[state.room] || state.room || 'living') : 'sky'); }, 900); }, 600);
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return store; });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
