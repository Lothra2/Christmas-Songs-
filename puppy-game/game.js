/* game.js: Patitas Felices. State, rooms, care actions, UI. Needs THREE, dogmesh.js, dog.js, adventures.js. */
(function () {
  'use strict';
  const T = THREE, TAU = Math.PI * 2;
  const $ = function (s) { return document.querySelector(s); };
  function h(tag, attrs) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'on') for (const ev in attrs.on) el.addEventListener(ev, attrs.on[ev]);
      else if (k === 'style') el.style.cssText = attrs[k];
      else if (k === 'class') el.className = attrs[k];
      else el.setAttribute(k, attrs[k]);
    }
    for (let i = 2; i < arguments.length; i++) if (arguments[i]) el.append(arguments[i]);
    return el;
  }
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
      r_living: 'Sala', r_kitchen: 'Cocina', r_bath: 'Baño', r_salon: 'Salón', r_park: 'Paseo', r_bedroom: 'Cuarto', r_adv: 'Aventura', studio: 'Diseñar', studioH: 'Diseña a {n}', custom: 'Diseñar mi perrito', ready: '¡Listo!', surprise: 'Sorpresa', original: 'Original',
      s_food: 'Comida', s_fun: 'Diversión', s_clean: 'Limpieza', s_energy: 'Energía', s_love: 'Amor',
      st_0: 'Cachorro', st_1: 'Jovencito', st_2: 'Adulto', lvl: 'Nivel',
      h_living: 'Toca el piso y {n} va caminando. ¡También le encantan las caricias!', h_kitchen: '¿Qué quiere comer {n}?', h_bath0: 'Frota a {n} con el jabón', h_bath1: '¡Cuánta espuma! Ahora enjuaga con la ducha',
      h_bath2: 'Seca a {n} con la toalla', h_bathDone: '¡{n} quedó brillando!', h_salon: 'Cepilla a {n} o pruébale ropa', h_brushDone: '¡Qué elegante se ve {n}!',
      h_park: 'Toca el suelo para lanzar la pelota', h_parkF: 'Toca el suelo para lanzar el frisbee', h_walk: 'Toca dónde quieres que vaya {n}. Arrastra para mirar alrededor', tool_walk: 'Pasear', h_bedroom: '¿{n} tiene sueño? Apaga la luz', h_sleep: 'Shhh... {n} está durmiendo',
      h_full: '¡{n} tiene la pancita llena!', h_rinse: 'Primero quita la espuma con la ducha', h_soapFirst: 'Primero ponle jabón', h_locked: 'Este truco se aprende en el nivel {l}',
      h_tired: '{n} tiene sueño. Llévalo a su cuarto', h_bubbles: '¡Revienta las burbujas!',
      t_sit: 'Sentado', t_paw: 'Da la pata', t_spin: 'Vuelta', t_bow: 'Reverencia', t_roll: 'Rueda', t_dance: 'Baila', t_playdead: 'Hazte el dormido', t_flip: 'Voltereta', t_bark: 'Habla',
      toy_bone: 'Juguete', toy_bubbles: 'Burbujas', tool_soap: 'Jabón', tool_shower: 'Ducha', tool_towel: 'Toalla', tool_brush: 'Cepillo', tool_ball: 'Pelota', tool_frisbee: 'Frisbee',
      go_beach: 'Ir a la playa', go_park: 'Ir al parque', sleep: 'Dormir', wake: 'Despertar',
      tab_tricks: 'Trucos', tab_toys: 'Juguetes', tab_care: 'Peinar', tab_head: 'Cabeza', tab_eyes: 'Lentes', tab_neck: 'Cuello', tab_back: 'Espalda', none: 'Nada',
      f_kibble: 'Croquetas', f_bone: 'Hueso', f_meat: 'Pollo', f_steak: 'Carne', f_carrot: 'Zanahoria', f_apple: 'Manzana', f_cheese: 'Queso', f_cookie: 'Galleta', f_cupcake: 'Pastelito', f_melon: 'Sandía', f_water: 'Agua', f_milk: 'Leche',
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
      r_living: 'Home', r_kitchen: 'Kitchen', r_bath: 'Bath', r_salon: 'Salon', r_park: 'Walk', r_bedroom: 'Bedroom', r_adv: 'Adventure', studio: 'Design', studioH: 'Design {n}', custom: 'Design my puppy', ready: 'Done!', surprise: 'Surprise', original: 'Original',
      s_food: 'Food', s_fun: 'Fun', s_clean: 'Clean', s_energy: 'Energy', s_love: 'Love',
      st_0: 'Puppy', st_1: 'Junior', st_2: 'Grown-up', lvl: 'Level',
      h_living: 'Tap the floor and {n} walks there. Petting works too!', h_kitchen: 'What does {n} want to eat?', h_bath0: 'Rub {n} with the soap', h_bath1: 'So much foam! Now rinse with the shower',
      h_bath2: 'Dry {n} with the towel', h_bathDone: '{n} is sparkling clean!', h_salon: 'Brush {n} or try some clothes', h_brushDone: '{n} looks so fancy!',
      h_park: 'Tap the ground to throw the ball', h_parkF: 'Tap the ground to throw the frisbee', h_walk: 'Tap where you want {n} to go. Drag to look around', tool_walk: 'Walk', h_bedroom: 'Is {n} sleepy? Turn off the light', h_sleep: 'Shhh... {n} is sleeping',
      h_full: "{n}'s tummy is full!", h_rinse: 'Rinse off the foam with the shower first', h_soapFirst: 'Use the soap first', h_locked: 'This trick unlocks at level {l}',
      h_tired: '{n} is sleepy. Take them to the bedroom', h_bubbles: 'Pop the bubbles!',
      t_sit: 'Sit', t_paw: 'Shake', t_spin: 'Spin', t_bow: 'Bow', t_roll: 'Roll over', t_dance: 'Dance', t_playdead: 'Play sleepy', t_flip: 'Backflip', t_bark: 'Speak',
      toy_bone: 'Chew toy', toy_bubbles: 'Bubbles', tool_soap: 'Soap', tool_shower: 'Shower', tool_towel: 'Towel', tool_brush: 'Brush', tool_ball: 'Ball', tool_frisbee: 'Frisbee',
      go_beach: 'Go to the beach', go_park: 'Go to the park', sleep: 'Sleep', wake: 'Wake up',
      tab_tricks: 'Tricks', tab_toys: 'Toys', tab_care: 'Brush', tab_head: 'Head', tab_eyes: 'Glasses', tab_neck: 'Neck', tab_back: 'Back', none: 'None',
      f_kibble: 'Kibble', f_bone: 'Bone', f_meat: 'Chicken', f_steak: 'Steak', f_carrot: 'Carrot', f_apple: 'Apple', f_cheese: 'Cheese', f_cookie: 'Cookie', f_cupcake: 'Pupcake', f_melon: 'Melon', f_water: 'Water', f_milk: 'Milk',
      levelUp: 'Level {l}!', grew: '{n} grew up!', newTrick: 'New trick: {t}', certH: 'Adoption certificate', certBy: '{p} adopted', certPromise: 'I promise food, baths, playtime and lots of love.',
      ok: "Let's play!", myDogs: 'My puppies', adoptMore: 'Adopt another', profile: 'My profile', days: 'Days together', meals: 'Meals', baths: 'Baths', tricks: 'Tricks', fetches: 'Throws', pets: 'Cuddles',
      save: 'Save', close: 'Close', reset: 'Erase everything', resetAsk: 'Are you sure? This erases your puppies and profile.', yes: 'Yes, erase', no: 'No',
      names: ['Luna', 'Coco', 'Max', 'Nala', 'Toby', 'Bella', 'Rocky', 'Daisy', 'Simba', 'Lola', 'Bruno', 'Kira', 'Sparky', 'Cookie', 'Cloud', 'Thor'],
    },
  };
  function tr(key, vars) {
    let s = (TXT[state.lang] || TXT.es)[key]; if (s === undefined) s = key;
    if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }

  /* ============ data ============ */
  const BREED_KEYS = ['boxer', 'golden', 'corgi', 'dalmatian', 'husky', 'pug', 'poodle', 'shiba', 'beagle'];
  const AVATARS = ['🦄', '🐱', '🦊', '🐼', '🐰', '🦋', '🌈', '⭐', '🐸', '🦁', '🐙', '🌸'];
  const STATS = [['food', '🍖', '#ff9f43'], ['fun', '🎾', '#4fcf86'], ['clean', '🫧', '#4fbff5'], ['energy', '💤', '#8a6bf2'], ['love', '💖', '#ff5c8d']];
  const ROOMS = [
    { id: 'living', icon: '🛋️', bg: 'living', need: 'love' }, { id: 'kitchen', icon: '🍖', bg: 'kitchen', need: 'food' }, { id: 'bath', icon: '🛁', bg: 'bath', need: 'clean' },
    { id: 'salon', icon: '🎀', bg: 'salon' }, { id: 'park', icon: '🌳', bg: 'park', need: 'fun' }, { id: 'bedroom', icon: '🌙', bg: 'bedroom', need: 'energy' }, { id: 'adv', icon: '⚔️' },
  ];
  const FOODS = [['kibble', '🥣', 16], ['bone', '🦴', 12], ['meat', '🍗', 22], ['steak', '🥩', 25], ['carrot', '🥕', 12], ['apple', '🍎', 12], ['cheese', '🧀', 14], ['cookie', '🍪', 10], ['cupcake', '🧁', 14], ['melon', '🍉', 12], ['water', '💧', 8], ['milk', '🥛', 10]];
  const TRICKS = [['sit', '🐕', 1, 2.2], ['bark', '🗣️', 1, 1.0], ['paw', '🐾', 1, 2.2], ['spin', '🌀', 2, 1.2], ['bow', '🙇', 2, 1.6], ['roll', '🔄', 3, 1.7], ['dance', '💃', 4, 3.2], ['playdead', '😴', 5, 3.0], ['flip', '🤸', 6, 1.3]];
  const STAGES = [{ scale: 0.88, head: 1.24 }, { scale: 1.06, head: 1.14 }, { scale: 1.22, head: 1.06 }];
  const stageOf = function (lvl) { return lvl < 3 ? 0 : lvl < 6 ? 1 : 2; };
  const xpNeed = function (lvl) { return 22 + lvl * 14; };
  const SAVE_KEY = 'patitas.v1';

  let state = { v: 1, lang: 'es', sound: true, player: null, dogs: [], cur: 0, room: 'living', place: 'park', friends: [], last: Date.now() };
  function upgrade(d) {
    if (!LOOKS[d.breed]) d.breed = 'golden';
    d.look = lookOf(d.breed, d.look); if (!d.power) d.power = { str: 3, spd: 3, mag: 3 };
    if (!d.element) d.element = d.breed === 'boxer' ? 'bolt' : ['fire', 'leaf', 'bolt', 'water'][(BREED_KEYS.indexOf(d.breed) + 3) % 4];
    ['points', 'wins', 'cup', 'statues'].forEach(function (k) { d[k] = d[k] || 0; }); d.best = d.best || {}; return d;
  }
  function newDog(breed, name) {
    return { id: Date.now().toString(36), breed: breed, name: name, stats: { food: 60, fun: 65, clean: 55, energy: 80, love: 70 }, brush: 40, xp: 0, level: 1,
      acc: { head: null, eyes: null, neck: 'red', back: null }, born: Date.now(), n: { meals: 0, baths: 0, tricks: 0, fetches: 0, pets: 0 } };
  }
  function cur() { return state.dogs[state.cur]; }
  function save() {
    state.last = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* storage may be unavailable */ }
  }
  function load(hot) {
    let s = null;
    if (hot && hot.player) s = hot;
    else { try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { s = null; } }
    if (s && s.v === 1 && Array.isArray(s.dogs)) {
      state = Object.assign(state, s);
      state.cur = clamp(state.cur | 0, 0, Math.max(0, state.dogs.length - 1));
      const mins = Math.min(600, (Date.now() - (state.last || Date.now())) / 60000);
      state.friends = Array.isArray(state.friends) ? state.friends : [];
      state.dogs.forEach(function (d) {
        upgrade(d);
        ['food', 'fun', 'clean', 'energy', 'love'].forEach(function (k) { d.stats[k] = Math.max(Math.min(d.stats[k], 30), d.stats[k] - mins * 0.5); });
        d.brush = Math.max(15, d.brush - mins * 0.5);
        d.stats.energy = Math.min(100, d.stats.energy + mins * 0.8);
      });
    }
  }

  /* ============ sound ============ */
  const audio = { ac: null, master: null, musicTimer: null, step: 0 };
  function initAudio() {
    if (audio.ac) { if (audio.ac.state === 'suspended') audio.ac.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      audio.ac = new AC(); audio.master = audio.ac.createGain(); audio.master.gain.value = state.sound ? 1 : 0; audio.master.connect(audio.ac.destination);
      startMusic();
    } catch (e) { audio.ac = null; }
  }
  function tone(freq, dur, type, vol, when, slideTo) {
    const ac = audio.ac; if (!ac) return;
    const t0 = ac.currentTime + (when || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(audio.master); o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(dur, vol, freq, when) {
    const ac = audio.ac; if (!ac) return;
    const t0 = ac.currentTime + (when || 0), n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 0.8; g.gain.value = vol || 0.1;
    src.connect(f); f.connect(g); g.connect(audio.master); src.start(t0);
  }
  const sfx = {
    pop: function () { tone(520, 0.09, 'sine', 0.2, 0, 900); },
    tap: function () { tone(660, 0.06, 'triangle', 0.12); },
    bark: function (pitch) { const p = pitch || 1; [0, 0.17].forEach(function (w) { tone(560 * p, 0.11, 'sawtooth', 0.13, w, 260 * p); tone(300 * p, 0.1, 'square', 0.06, w, 170 * p); noise(0.08, 0.08, 900 * p, w); }); },
    munch: function () { noise(0.07, 0.16, 700); tone(180, 0.06, 'square', 0.05); },
    splash: function () { noise(0.25, 0.1, 2600); },
    scrub: function () { noise(0.09, 0.07, 3800); },
    sparkle: function () { [1320, 1760, 2100].forEach(function (f, i) { tone(f, 0.16, 'sine', 0.07, i * 0.05); }); },
    squeak: function () { tone(900, 0.13, 'square', 0.07, 0, 1500); },
    heart: function () { tone(700, 0.1, 'sine', 0.07, 0, 1000); },
    whoosh: function () { noise(0.3, 0.08, 500); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.14, i * 0.09); }); },
    level: function () { [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.15, i * 0.1); }); },
    snore: function () { tone(110, 0.5, 'sine', 0.05, 0, 80); },
    tick: function () { tone(440, 0.12, 'triangle', 0.2); }, go: function () { tone(880, 0.22, 'triangle', 0.2); },
    coin: function (n) { const k = Math.pow(2, Math.min(n || 0, 14) / 12); tone(988 * k, 0.07, 'square', 0.05); tone(1319 * k, 0.16, 'square', 0.05, 0.06); },
    power: function () { [440, 554, 659, 880, 1109].forEach(function (f, i) { tone(f, 0.18, 'sawtooth', 0.05, i * 0.045, f * 1.3); }); },
    boom: function () { noise(0.28, 0.4, 180); tone(150, 0.25, 'sine', 0.35, 0, 45); }, bonk: function () { tone(220, 0.14, 'square', 0.1, 0, 90); noise(0.06, 0.15, 400); },
    splat: function () { noise(0.2, 0.35, 500); tone(260, 0.2, 'sine', 0.15, 0, 70); }, shield: function () { tone(1200, 0.3, 'sine', 0.14, 0, 1900); tone(600, 0.25, 'triangle', 0.1); },
    heal: function () { [523, 659, 784, 988, 1175].forEach(function (f, i) { tone(f, 0.35, 'sine', 0.09, i * 0.08); }); }, charge: function () { tone(110, 0.8, 'sawtooth', 0.08, 0, 700); noise(0.7, 0.06, 900); },
    fire: function () { noise(0.6, 0.3, 420); tone(200, 0.5, 'sawtooth', 0.07, 0, 60); }, water: function () { noise(0.7, 0.25, 1500); tone(500, 0.4, 'sine', 0.1, 0, 180); }, leaf: function () { noise(0.5, 0.16, 3200); tone(700, 0.35, 'triangle', 0.08, 0, 1400); }, bolt: function () { noise(0.4, 0.45, 2200); tone(1800, 0.18, 'sawtooth', 0.14, 0, 90); noise(0.5, 0.3, 160, 0.08); },
    yip: function () { tone(880, 0.09, 'sawtooth', 0.08, 0, 600); },
  };
  function startMusic() {
    const chords = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
    const mel = [784, 0, 659, 784, 880, 0, 784, 659, 523, 0, 587, 659, 587, 0, 0, 0, 698, 0, 659, 698, 784, 0, 698, 587, 494, 0, 523, 587, 523, 0, 0, 0];
    const fast = { race: { b: [[262, 330, 392], [349, 440, 523], [392, 494, 587], [330, 392, 494]], m: [784, 784, 0, 880, 988, 0, 784, 0, 1047, 0, 880, 1047, 698, 0, 880, 0, 784, 988, 0, 1175, 988, 0, 784, 0, 659, 784, 988, 0, 784, 0, 659, 0] }, battle: { b: [[220, 262, 330], [175, 220, 262], [196, 247, 294], [165, 208, 247]], m: [659, 0, 659, 698, 659, 0, 523, 0, 587, 0, 523, 440, 523, 0, 0, 0, 587, 0, 587, 659, 698, 0, 587, 0, 494, 0, 415, 494, 659, 0, 0, 0] } };
    setInterval(function () {
      const q = fast[audio.mode]; if (!q || !audio.ac || audio.ac.state !== 'running' || !state.sound) return;
      const i = audio.fs = ((audio.fs || 0) + 1) % 32, c = q.b[Math.floor(i / 8)];
      if (i % 2 === 0) tone(c[0] / 2, 0.13, 'triangle', 0.13); else tone(c[(i >> 1) % 3], 0.08, 'square', 0.016);
      if (i % 4 === 0) tone(120, 0.1, 'sine', 0.22, 0, 45); if (i % 4 === 2) noise(0.07, 0.09, 2600); noise(0.025, 0.025, 7000);
      if (q.m[i]) tone(q.m[i], 0.14, 'square', 0.022);
    }, 150);
    audio.musicTimer = setInterval(function () {
      if (!audio.ac || audio.ac.state !== 'running' || !state.sound || (audio.mode && audio.mode !== 'home')) return;
      const i = audio.step++ % 32, c = chords[Math.floor(i / 8) % 4], quiet = sleeping ? 0.35 : 1;
      tone(c[i % 3] / 2, 0.3, 'triangle', 0.035 * quiet);
      if (i % 8 === 0) tone(c[0] / 4, 0.9, 'sine', 0.06 * quiet);
      if (mel[i] && !sleeping) tone(mel[i], 0.26, 'sine', 0.03);
    }, 260);
  }
  function setSound(on) {
    state.sound = on; if (audio.master) audio.master.gain.value = on ? 1 : 0;
    $('#soundBtn').textContent = $('#titleSound').textContent = on ? '🔊' : '🔇'; save();
  }

  /* ============ scene ============ */
  const canvas = $('#gl');
  const renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
  renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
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
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -4.2; sun.shadow.camera.right = 4.2; sun.shadow.camera.top = 4.2; sun.shadow.camera.bottom = -4.2; sun.shadow.camera.far = 25; sun.shadow.radius = 4.5; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  scene.add(sun);
  const rim = new T.DirectionalLight(0xffd6ec, 0.6); rim.position.set(-4, 4, -5); scene.add(rim);
  const ground = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.5, color: 0x2a1236 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const LIGHTS = { def: [0xfff8f0, 0xc89a78, 0.62, 0xffedd2, 1.0], bedroom: [0xa9a4ff, 0x5a3a6a, 0.6, 0xffc890, 0.75], sleep: [0x7f86e8, 0x2c2850, 0.42, 0x8ea0ff, 0.3], park: [0xeaf6ff, 0x8fae60, 0.66, 0xfff0cc, 1.15], salon: [0xffffff, 0xd8a8e8, 0.68, 0xfff4f4, 0.95], race: [0xdcefff, 0x6f9a48, 0.4, 0xfff0cc, 0.78], arena: [0xe8d4ff, 0xb08060, 0.66, 0xffdcb0, 1.1], magic: [0xb8d4ff, 0x3a6a80, 0.62, 0xd8ecff, 0.85] };
  /* the sun comes from the same side as the window painted in each room */
  const SUNX = { living: -3.8, kitchen: 4.2, shelter: -3.6, salon: 2.4, bath: 1.2, bedroom: 2.6, park: 2.6, beach: -2.6, arena: 2.2, camp: 3, sky: -2.4 };
  function setLights(k) { const L = LIGHTS[k] || LIGHTS.def; hemi.color.setHex(L[0]); hemi.groundColor.setHex(L[1]); hemi.intensity = L[2]; sun.color.setHex(L[3]); sun.intensity = L[4]; const side = SUNX[bgNow] || 3.2; sun.position.set(side, k === 'race' ? 9 : 7, k === 'race' ? 3 : 5); sun.userData.off = sun.position.clone(); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld(); rim.position.x = -side; }
  /* the 3D places. The camera sits on a small rig: it follows the dog and turns a little when you drag */
  const worlds = window.Worlds(scene), rig = { x: 0, z: 0, yaw: 0, want: 0 };
  function placeCam(dt) {
    const k = dt === undefined ? 1 : Math.min(1, dt * 3.2), play = mode === 'game' && dog && !studioOn, w = worlds.now(), open = w && w.def.open;
    const tx = play ? dog.root.position.x * 0.78 : 0, tz = play ? Math.min(0.2, dog.root.position.z * 0.62) : 0;
    rig.x += (tx - rig.x) * k; rig.z += (tz - rig.z) * k; const e = dt === undefined ? 1 : Math.min(1, dt * 5); camLookNow += (camLook - camLookNow) * e; camSideNow += (camSide - camSideNow) * e;
    const drift = mode === 'title' ? Math.sin(now * 0.16) * 0.2 : play && !ptr ? Math.sin(now * 0.22) * 0.025 : 0; rig.yaw += ((play || mode === 'title' ? rig.want + drift : 0) - rig.yaw) * e;
    const fx = rig.x + camSideNow, lim = open ? 9 : 4.5; const cx = clamp(fx + Math.sin(rig.yaw) * camDist, -lim, lim);
    camera.position.set(cx, 1.7, rig.z + Math.cos(rig.yaw) * camDist); camera.lookAt(fx, camLookNow, rig.z);
    if (play) { const o = sun.userData.off; if (o) { sun.target.position.set(dog.root.position.x, 0, dog.root.position.z); sun.position.copy(o).add(sun.target.position); sun.target.updateMatrixWorld(); } }
  }
  let studioOn = false, dprCap = 2, camDist = 7.4, camLook = 0.62, camLookNow = 0.62, camSide = 0, camSideNow = 0;
  function resize() {
    const w = canvas.clientWidth, hgt = canvas.clientHeight; if (!w || !hgt) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap)); renderer.setSize(w, hgt, false); worlds.height(hgt * renderer.getPixelRatio());
    camera.aspect = w / hgt; camDist = 7.4 * Math.max(1, Math.pow(1.15 / camera.aspect, 0.75));
    if (adv && adv.active()) { camera.updateProjectionMatrix(); return; } placeCam(); camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  function M(c, r) { return new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: r === undefined ? 0.7 : r }); }
  function mk(geo, m, x, y, z) { const o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; return o; }
  const SPH = new T.SphereGeometry(1, 20, 14);
  function sp(m, sx, sy, sz, x, y, z) { const o = mk(SPH, m, x, y, z); o.scale.set(sx, sy, sz); return o; }

  /* props */
  const props = {};
  (function buildProps() {
    /* food bowl */
    const bowl = new T.Group(); bowl.position.set(1.0, 0, 0.6);
    bowl.add(mk(new T.CylinderGeometry(0.36, 0.42, 0.2, 28), M(0xff5c8d, 0.4), 0, 0.1, 0));
    bowl.add(mk(new T.CylinderGeometry(0.31, 0.31, 0.02, 28), M(0xd93a6e, 0.5), 0, 0.2, 0));
    const paw = sp(M(0xffffff), 0.05, 0.05, 0.02, 0, 0.1, 0.4); bowl.add(paw);
    props.bowl = bowl; props.foodSlot = new T.Group(); props.foodSlot.position.y = 0.21; bowl.add(props.foodSlot);
    /* bathtub */
    const tub = new T.Group(); const white = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, side: T.DoubleSide });
    const shell = mk(new T.CylinderGeometry(1.0, 0.82, 0.5, 36, 1, true), white, 0, 0.3, 0); shell.receiveShadow = true; tub.add(shell);
    const rimT = mk(new T.TorusGeometry(1.0, 0.07, 10, 36), M(0xff9ec4, 0.3), 0, 0.55, 0); rimT.rotation.x = Math.PI / 2; tub.add(rimT);
    tub.add(mk(new T.CylinderGeometry(0.82, 0.82, 0.04, 30), white, 0, 0.06, 0));
    const water = mk(new T.CircleGeometry(0.95, 32), new T.MeshStandardMaterial({ color: 0x7fd6ff, roughness: 0.1, transparent: true, opacity: 0.75 }), 0, 0.36, 0); water.rotation.x = -Math.PI / 2; water.castShadow = false; tub.add(water);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + Math.random(), r = 0.55 + Math.random() * 0.35, k = 0.08 + Math.random() * 0.09; tub.add(sp(M(0xffffff, 0.4), k, k * 0.8, k, Math.cos(a) * r, 0.38, Math.sin(a) * r)); }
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
    props.ball = sp(M(0xc8f03c, 0.9), 0.14, 0.14, 0.14); const seam = mk(new T.TorusGeometry(1, 0.08, 6, 20), M(0xffffff)); seam.rotation.x = 1; props.ball.add(seam);
    const fr = new T.Group(); fr.add(mk(new T.CylinderGeometry(0.26, 0.28, 0.035, 26), M(0xff5c8d, 0.4))); const frr = mk(new T.TorusGeometry(0.26, 0.03, 8, 26), M(0xffc843, 0.4)); frr.rotation.x = Math.PI / 2; fr.add(frr); props.frisbee = fr;
    const bone = new T.Group(), bm = M(0x4fbff5, 0.5); const stick = mk(new T.CylinderGeometry(0.05, 0.05, 0.3, 10), bm); stick.rotation.z = Math.PI / 2; bone.add(stick);
    [[-0.16, 0.045], [-0.16, -0.045], [0.16, 0.045], [0.16, -0.045]].forEach(function (p) { bone.add(sp(bm, 0.065, 0.065, 0.065, p[0], p[1], 0)); }); props.bone = bone;
    const soft = drawTex(function (x) { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(30,12,44,.85)'); g.addColorStop(0.62, 'rgba(30,12,44,.7)'); g.addColorStop(1, 'rgba(30,12,44,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    [['bowl', 1.2, 1.2], ['tub', 2.25, 2.25], ['bed', 3.1, 2.7], ['podium', 3.0, 3.0]].forEach(function (q) { const m = new T.Mesh(new T.PlaneGeometry(q[1], q[2]), new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0.75 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.011; props[q[0]].add(m); });
    for (const k in props) { props[k].visible = false; if (k !== 'foodSlot' && k !== 'duck') scene.add(props[k]); }
  })();

  /* 3D food models */
  function buildFood(id) {
    const g = new T.Group();
    if (id === 'kibble') { for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.03 + (i % 5) * 0.045; g.add(sp(M(i % 2 ? 0x9a5a2c : 0xc27a3e, 0.9), 0.055, 0.045, 0.055, Math.cos(a) * r, 0.03 + (i % 3) * 0.035, Math.sin(a) * r)); } }
    else if (id === 'water' || id === 'milk') { const c = mk(new T.CylinderGeometry(0.3, 0.3, 0.03, 26), new T.MeshStandardMaterial({ color: id === 'water' ? 0x6fd0ff : 0xffffff, roughness: 0.1, transparent: true, opacity: 0.9 }), 0, 0.01, 0); g.add(c); }
    else if (id === 'bone') { const w = M(0xfff6e6, 0.6); const s = mk(new T.CylinderGeometry(0.045, 0.045, 0.34, 10), w, 0, 0.09, 0); s.rotation.z = Math.PI / 2; g.add(s); [[-0.18, 0.13], [-0.18, 0.05], [0.18, 0.13], [0.18, 0.05]].forEach(function (p) { g.add(sp(w, 0.062, 0.062, 0.062, p[0], p[1], 0)); }); }
    else if (id === 'meat') { g.add(sp(M(0xc9772e, 0.6), 0.17, 0.14, 0.14, -0.06, 0.14, 0)); const s = mk(new T.CylinderGeometry(0.03, 0.03, 0.2, 8), M(0xfff6e6), 0.14, 0.14, 0); s.rotation.z = Math.PI / 2; g.add(s); g.add(sp(M(0xfff6e6), 0.045, 0.045, 0.045, 0.25, 0.165, 0)); g.add(sp(M(0xfff6e6), 0.045, 0.045, 0.045, 0.25, 0.115, 0)); }
    else if (id === 'steak') { g.add(sp(M(0xd8443c, 0.5), 0.25, 0.06, 0.19, 0, 0.07, 0)); g.add(sp(M(0xffe3d8, 0.5), 0.26, 0.05, 0.2, 0.01, 0.06, 0.01)); g.add(sp(M(0xfff6e6, 0.5), 0.05, 0.065, 0.05, -0.08, 0.075, 0.02)); }
    else if (id === 'carrot') { const c = mk(new T.ConeGeometry(0.08, 0.38, 12), M(0xff8a2c, 0.6), 0, 0.1, 0); c.rotation.z = Math.PI / 2 + 0.2; g.add(c); for (let i = -1; i <= 1; i++) { const l = sp(M(0x4fcf86), 0.03, 0.09, 0.03, -0.22, 0.17 + Math.abs(i) * -0.02, i * 0.04); l.rotation.z = 0.8 + i * 0.3; g.add(l); } }
    else if (id === 'apple') { g.add(sp(M(0xe8323e, 0.35), 0.16, 0.15, 0.16, 0, 0.16, 0)); g.add(mk(new T.CylinderGeometry(0.012, 0.012, 0.08, 6), M(0x6b4423), 0, 0.33, 0)); const l = sp(M(0x4fcf86), 0.06, 0.012, 0.035, 0.05, 0.34, 0); l.rotation.z = 0.4; g.add(l); }
    else if (id === 'cheese') { const c = mk(new T.CylinderGeometry(0.26, 0.26, 0.16, 3), M(0xffc843, 0.5), 0, 0.09, 0); c.scale.z = 0.7; g.add(c); [[0.05, 0.17, 0.02], [-0.07, 0.17, -0.03], [0.0, 0.1, 0.12]].forEach(function (p) { g.add(sp(M(0xe49a12), 0.03, 0.02, 0.03, p[0], p[1], p[2])); }); }
    else if (id === 'cookie') { const c = mk(new T.CylinderGeometry(0.19, 0.19, 0.05, 20), M(0xd9a05b, 0.9), 0, 0.09, 0); c.rotation.x = 0.5; g.add(c); for (let i = 0; i < 6; i++) { const a = i * 1.1; g.add(sp(M(0x5a3420), 0.03, 0.025, 0.03, Math.cos(a) * 0.1, 0.12 + Math.sin(a) * -0.045, Math.sin(a) * 0.09 + 0.02)); } }
    else if (id === 'cupcake') { g.add(mk(new T.CylinderGeometry(0.15, 0.11, 0.16, 16), M(0x8a6bf2, 0.7), 0, 0.08, 0)); g.add(sp(M(0xff9ec4, 0.5), 0.17, 0.09, 0.17, 0, 0.19, 0)); g.add(sp(M(0xff9ec4, 0.5), 0.12, 0.08, 0.12, 0, 0.27, 0)); g.add(sp(M(0xffc4dc, 0.5), 0.07, 0.06, 0.07, 0, 0.34, 0)); g.add(sp(M(0xe8323e, 0.3), 0.04, 0.04, 0.04, 0, 0.4, 0)); }
    else if (id === 'melon') { const a = mk(new T.CylinderGeometry(0.26, 0.26, 0.07, 24, 1, false, 0, Math.PI), M(0x3faa5e, 0.6), 0, 0.03, 0); a.rotation.set(Math.PI / 2, 0, -Math.PI / 2); g.add(a); const b2 = mk(new T.CylinderGeometry(0.22, 0.22, 0.075, 24, 1, false, 0, Math.PI), M(0xff4f66, 0.6), 0, 0.03, 0); b2.rotation.copy(a.rotation); g.add(b2); g.rotation.z = Math.PI; g.position.y = 0.3; const wrap = new T.Group(); wrap.add(g); [[-0.08, 0.14], [0.06, 0.12], [0, 0.2]].forEach(function (p) { wrap.add(sp(M(0x2b2024), 0.015, 0.022, 0.045, p[0], p[1], 0)); }); return wrap; }
    return g;
  }

  /* ============ particles ============ */
  function emojiTex(ch) {
    const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
    x.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 48, 54);
    const t = new T.CanvasTexture(c); return t;
  }
  function drawTex(fn) { const c = document.createElement('canvas'); c.width = c.height = 64; fn(c.getContext('2d')); return new T.CanvasTexture(c); }
  const TEX = {
    heart: emojiTex('💖'), star: emojiTex('✨'), zzz: emojiTex('💤'), note: emojiTex('🎵'),
    bubble: drawTex(function (x) { x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 3; x.fillStyle = 'rgba(190,235,255,.35)'; x.beginPath(); x.arc(32, 32, 27, 0, TAU); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(22, 20, 7, 4, -0.7, 0, TAU); x.fill(); }),
    drop: drawTex(function (x) { x.fillStyle = 'rgba(120,205,255,.9)'; x.beginPath(); x.moveTo(32, 6); x.bezierCurveTo(56, 40, 48, 58, 32, 58); x.bezierCurveTo(16, 58, 8, 40, 32, 6); x.fill(); }),
    dot: drawTex(function (x) { x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 26, 0, TAU); x.fill(); }),
    leaf: emojiTex('🍃'), fly: emojiTex('🦋'), spark: drawTex(function (x) { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }),
    square: drawTex(function (x) { x.fillStyle = '#fff'; x.fillRect(12, 20, 40, 24); }),
  };
  const parts = [];
  function spawn(tex, x, y, z, o) {
    o = o || {};
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: o.color || 0xffffff, blending: tex === TEX.spark ? T.AdditiveBlending : T.NormalBlending }));
    s.position.set(x, y, z); const size = o.size || 0.3; s.scale.setScalar(size); scene.add(s);
    parts.push({ s: s, vx: o.vx || 0, vy: o.vy === undefined ? 0.8 : o.vy, vz: o.vz || 0, g: o.g || 0, life: 0, max: o.life || 1.2, size: size, grow: o.grow || 0, wob: o.wob || 0, floor: o.floor });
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
      const u = p.life / p.max; p.s.material.opacity = u > 0.7 ? (1 - u) / 0.3 : 1; p.s.scale.setScalar(p.size * (1 + p.grow * u) * Math.min(1, p.life * 8));
      if (u >= 1 || (p.floor !== undefined && p.s.position.y < p.floor)) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); }
    }
  }
  /* timers on game time */
  const timers = []; let now = 0;
  function after(sec, fn) { timers.push({ at: now + sec, fn: fn }); }
  function clearTimers() { timers.length = 0; }

  /* ============ the dog in the world ============ */
  let quality = 1, statues = [], adv = null;
  let dog = null, dogKey = '', mode = 'boot', seq = false, sleeping = false, tool = 'hand', toy = 'ball', salonTab = 'care', livingTab = 'tricks';
  let bath = { stage: 0, foam: 0, dry: 0 };
  const bubbles = [];
  const tmpV = new T.Vector3();

  function makeDog(look, d) {
    if (dog) dog.dispose();
    dog = new Dog(look, { shells: 14 }); dog.setQuality(quality); scene.add(dog.root); dogKey = look.breed;
    if (d) { applyLook(d); dog.autoIdle = true; }
    dog.onIdleBit = function (bit) { if (mode !== 'game') return; if (bit === 'bark') sfx.bark(pitch()); if (bit === 'yawn') tone(500, 0.5, 'sine', 0.05, 0, 250); };
    return dog;
  }
  function pitch() { const d = cur(); return d ? [1.5, 1.2, 1][stageOf(d.level)] : 1.3; }
  function applyLook(d) {
    const st = STAGES[stageOf(d.level)]; dog.setGrowth(st.scale, st.head);
    ['head', 'eyes', 'neck', 'back'].forEach(function (s) { dog.setAccessory(s, d.acc[s]); });
    dog.setDirt(clamp((70 - d.stats.clean) / 50, 0, 1)); dog.setMess(clamp((70 - d.brush) / 50, 0, 1)); dog.setFoam(0); dog.setWet(0);
  }
  function mood() { const s = cur().stats; return (s.food + s.fun + s.clean + s.energy + s.love) / 500; }

  /* ============ rooms ============ */
  let bgNow = '', fadeN = 0;
  function setBg(name) {
    if (bgNow === name) return; bgNow = name || ''; rig.want = 0; ground.visible = !name;
    if (!name) { worlds.hide(); return; }
    const f = $('#fade'), n = ++fadeN; f.classList.add('on'); f.offsetWidth; const w = worlds.show(name), t0 = performance.now();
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
  function go(x, z, speed, cb, free) {
    const w = worlds.now(), p = dog.root.position; if (w) w.extra = free ? [] : statues.map(function (q) { return [q.g.position.x, q.g.position.z, 0.46]; }).concat(props.bowl.visible ? [[props.bowl.position.x, props.bowl.position.z, 0.42]] : []);
    const path = free === 'straight' ? [[x, z]] : worlds.route(p.x, p.z, x, z, 0.32 + 0.16 * dog.growth), next = function () { const q = path.shift(); if (!q) { if (cb) cb(); return; } dog.moveTo(q[0], q[1], speed, next); }; next();
  }
  /* idle gestures and strolls give way at once to whatever the player asks for */
  let tricking = false;
  function ready() { if (seq || (tricking && dog.busy())) return false; tricking = false; idleT = 0; if (dog.busy()) { dog.move = null; dog.play(dog.hold, 0); } return true; }
  function offBed() { if (state.room === 'bedroom' && dog.hold === 'lie') { dog.hold = 'idle'; dog.play('idle', 0); dog.autoIdle = true; } }
  function walkTo(x, z, look) {
    if (sleeping || !ready()) return;
    if (state.room === 'bedroom' && Math.hypot(x, z) < 1.15 && !look) { ring.position.set(x, 0.03, z); ringT = 0; toBed(); return; }
    offBed(); const w = worlds.now(), pad = 0.32 + 0.16 * dog.growth, end = worlds.route(dog.root.position.x, dog.root.position.z, x, z, pad).pop(); if (!look) { ring.position.set(end[0], 0.03, end[1]); ringT = 0; }
    const far = Math.hypot(end[0] - dog.root.position.x, end[1] - dog.root.position.z); go(end[0], end[1], far > 2.6 ? 3.0 : 1.9, function () { if (look) { dog.faceTo(look.x, look.z); dog.play('tilt', 0.9, function () { dog.play('happy', 0.84, function () { dog.face(0.45); }); }); sfx.yip(); } else dog.face(0.45); });
    if (w && Math.random() < 0.5) add('fun', 1);
  }
  function toBed(cb) { const done = function () { dog.setHold('lie'); dog.autoIdle = false; dog.face(0.45); if (cb) cb(); }; if (Math.hypot(dog.root.position.x, dog.root.position.z) < 0.1) { done(); return; } go(0, 0, 1.9, done); }
  const FX = { heart: ['heart', 0.3], star: ['star', 0.3], spark: ['star', 0.24], drop: ['drop', 0.14], bubble: ['bubble', 0.2], leaf: ['leaf', 0.3], petal: ['dot', 0.1, 0xffb2d2], steam: ['dot', 0.16, 0xffffff], fly: ['fly', 0.3] };
  function touchThing(q) {
    const f = FX[q.fx], down = q.fx === 'leaf' || q.fx === 'petal'; burst(TEX[f[0]], q, down ? 12 : 7, { size: f[1], spread: q.r * 1.3, v: 1.3, vy: down ? -0.6 : 0.7, g: down ? 0.4 : 0, life: down ? 2 : 1.3, color: f[2], wob: 3 });
    if (q.fx === 'drop') sfx.splash(); else if (q.fx === 'bubble') sfx.squeak(); else if (down) sfx.whoosh(); else sfx.sparkle(); worlds.hop(q.id); add('fun', 1.5);
    if (WALK[state.room] && !seq) walkTo(q.x, q.z + 0.4, q); else if (!dog.busy()) dog.play('tilt', 0.8);
  }
  function wander(dt) {
    ringT += dt; const u = Math.min(1, ringT / 0.7); ring.visible = u < 1; ring.scale.setScalar(0.18 + u * 0.4); ring.material.opacity = (1 - u) * 0.9;
    if (state.room === 'bedroom') { const k = props.bed.scale.x, d = Math.hypot(dog.root.position.x, dog.root.position.z), q = clamp((1.42 * k - d) / (0.4 * k), 0, 1), e = q * q * (3 - 2 * q); dog.root.position.y = 0.16 * k * e; dog.floorY = 0.235 * k * e; }
    if (!WALK[state.room] || seq || sleeping || ptr || dog.busy() || dog.hold === 'lie' || !$('#modal').hidden || studioOn || bubbles.length) { idleT = 0; return; }
    if ((idleT += dt) > 9) { idleT = -Math.random() * 6; const h0 = WALK[state.room], a = Math.random() * TAU, R = state.room === 'park' ? 2.4 : 1.7; const x = h0[0] + Math.cos(a) * R, z = h0[1] - 0.3 + Math.sin(a) * R * 0.7; if (state.room === 'bedroom' && Math.hypot(x, z) < 1.5) return; go(x, z, 1.3, function () { dog.face(0.45); if (Math.random() < 0.4) dog.play('tilt', 0.9); }); }
  }
  function hint(key, vars, sticky) {
    const el = $('#hint'); el.textContent = tr(key, Object.assign({ n: cur() ? cur().name : '' }, vars || {})); el.classList.remove('off');
    clearTimeout(hint.t); if (!sticky) hint.t = setTimeout(function () { el.classList.add('off'); }, 4200);
  }
  function resetWorld() {
    clearTimers(); seq = false; sleeping = false;
    ['bowl', 'tub', 'bed', 'podium', 'ball', 'frisbee', 'bone'].forEach(function (k) { props[k].visible = false; });
    while (props.foodSlot.children.length) props.foodSlot.remove(props.foodSlot.children[0]);
    bubbles.forEach(function (b) { scene.remove(b.m); }); bubbles.length = 0;
    statues.forEach(function (x) { x.dog.dispose(); scene.remove(x.g); }); statues = [];
    scene.add(props.ball); scene.add(props.frisbee); scene.add(props.bone);
    tricking = false; if (dog) { dog.move = null; dog.floorY = 0; dog.root.position.set(0, 0, 0); dog.setHold('idle'); dog.play('idle', 0); dog.face(0.45); dog.setFoam(0); dog.autoIdle = true; }
    bath = { stage: 0, foam: 0, dry: 0 }; worlds.dim(1, 1, 1); ringT = 9; idleT = 0; rig.want = 0;
  }
  const PARKHINT = { ball: 'h_park', frisbee: 'h_parkF', walk: 'h_walk' };
  function enterRoom(id, quiet) {
    if (id === 'adv') { sfx.pop(); adv.hub(); return; }
    resetWorld(); state.room = id; tool = 'hand';
    const d = cur(); let lights = 'def';
    if (id === 'living') { setBg('living'); hint('h_living'); showStatues(d); hangPortrait(); }
    if (id === 'kitchen') { setBg('kitchen'); props.bowl.visible = true; dog.root.position.set(-0.35, 0, 0); hint('h_kitchen'); }
    if (id === 'bath') {
      setBg('bath'); props.tub.visible = true; const k = 0.42 + 0.42 * dog.growth; props.tub.scale.set(1.2 * k, k, k);
      dog.root.position.set(0, 0.12, 0); dog.floorY = 0.12; dog.setHold('sit'); dog.face(0.3); dog.autoIdle = false; tool = 'soap'; hint('h_bath0', null, true);
    }
    if (id === 'salon') { setBg('salon'); props.podium.visible = true; dog.root.position.set(0, 0.14, 0); dog.floorY = 0.14; dog.autoIdle = false; tool = salonTab === 'care' ? 'brush' : 'hand'; lights = 'salon'; hint('h_salon'); }
    if (id === 'park') { setBg(state.place); lights = 'park'; dog.root.position.set(0, 0, 0.4); hint(PARKHINT[toy]); }
    if (id === 'bedroom') { setBg('bedroom'); lights = 'bedroom'; props.bed.visible = true; const k = 0.7 + 0.3 * dog.growth; props.bed.scale.setScalar(k); dog.root.position.set(0, 0.16 * k, 0); dog.floorY = 0.235 * k; dog.setHold('lie'); dog.autoIdle = false; hint('h_bedroom'); hangPortrait(); }
    setLights(lights); applyLook(d); buildTray(); buildNav(); if (!quiet) sfx.pop(); save();
  }

  function showStatues(d) {
    const tint = [0xc9743a, 0xc9d3e0, 0xffae1a];
    for (let i = 0; i < d.statues; i++) {
      const g = new T.Group(), sd = new Dog(d.look, { gold: true, cell: 0.03 }); sd.U.uGlowC.value.set(tint[i]).convertSRGBToLinear(); ['head', 'neck'].forEach(function (q) { sd.setAccessory(q, d.acc[q]); }); sd.root.traverse(function (o) { if (o.isMesh && !o.isSkinnedMesh && o.material.metalness > 0.8) { o.material = o.material.clone(); o.material.color.copy(sd.U.uGlowC.value); } });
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
    if (up && adv && adv.active()) { banner(tr('levelUp', { l: d.level })); const st = STAGES[stageOf(d.level)]; dog.setGrowth(st.scale, st.head); } else if (up) after(0.6, function () { levelUp(d); });
    refreshHud();
  }
  function levelUp(d) {
    const before = stageOf(d.level - 1), stg = stageOf(d.level);
    sfx.level(); confetti(); banner(stg !== before ? tr('grew', { n: d.name }) : tr('levelUp', { l: d.level }));
    if (stg !== before) { const st = STAGES[stg]; dog.setGrowth(st.scale, st.head); if (state.room === 'bath' || state.room === 'bedroom') enterRoom(state.room, true); }
    const nt = TRICKS.filter(function (t) { return t[2] === d.level; })[0];
    if (nt) after(2.2, function () { banner(tr('newTrick', { t: tr('t_' + nt[0]) })); sfx.win(); buildTray(); });
    if (!seq && !dog.busy() && !sleeping) dog.play('happy', 1.26);
    buildTray(); save();
  }
  function banner(text, ms) { const b = $('#banner'); b.textContent = text; b.classList.add('on'); clearTimeout(banner.t); banner.t = setTimeout(function () { b.classList.remove('on'); }, ms || 1900); }
  function celebrate(xp) {
    const p = dog.point('head', tmpV); burst(TEX.star, p, 8, { size: 0.3, vy: 0.8 }); burst(TEX.heart, p, 4, { size: 0.3 }); sfx.win(); gainXp(xp);
  }

  /* ============ HUD ============ */
  function buildStats() {
    const box = $('#stats'); box.textContent = '';
    STATS.forEach(function (s) { box.append(h('div', { class: 'stat', id: 'st_' + s[0], title: tr('s_' + s[0]) }, icon(['x', { food: 'drum', fun: 'ball', clean: 'duck', energy: 'moon', love: 'heart' }[s[0]]], s[1]), h('div', { class: 'bar' }, h('i', { style: 'background:' + s[2] })))); });
  }
  function refreshHud() {
    const d = cur(); if (!d) return;
    $('#playerFace').textContent = AVATARS[state.player.avatar] || AVATARS[0]; $('#playerLabel').textContent = state.player.name; $('#playerSub').textContent = tr('profile');
    $('#dogLabel').textContent = d.name; $('#dogSub').textContent = tr('lvl') + ' ' + d.level + ' · ' + tr('st_' + stageOf(d.level));
    portrait(d.look, d.acc, function (u) { const f = $('#dogFace'); f.textContent = ''; f.style.background = 'url(' + u + ') center/cover #cdeaf5'; }); $('#rankChip').textContent = '🏆 ' + d.points;
    $('#xpBar').style.width = Math.round(d.xp / xpNeed(d.level) * 100) + '%';
    STATS.forEach(function (s) { const el = $('#st_' + s[0]); if (!el) return; const v = d.stats[s[0]]; el.querySelector('i').style.width = Math.round(v) + '%'; el.classList.toggle('low', v < 35); });
    document.querySelectorAll('#nav button').forEach(function (b) { const r = ROOMS.filter(function (x) { return x.id === b.dataset.room; })[0]; const dot = b.querySelector('.dot'); if (dot) dot.hidden = !(r.need && d.stats[r.need] < 35); });
  }
  function buildNav() {
    const nav = $('#nav'); nav.textContent = '';
    ROOMS.forEach(function (r) {
      const b = h('button', { 'data-room': r.id, class: (state.room === r.id ? 'on' : '') + (r.id === 'adv' ? 'adv' : ''), on: { click: function () { initAudio(); if (state.room !== r.id) enterRoom(r.id); } } },
        h('span', { class: 'dot', hidden: '' }), icon(['x', { living: 'sofa', kitchen: 'bowl', bath: 'tub', salon: 'bow', park: 'tree', bedroom: 'moon', adv: 'trophy' }[r.id]], r.icon), h('span', { class: 'l', text: tr('r_' + r.id) }));
      nav.append(b);
    });
    refreshHud();
  }
  /* icon: a tiny 3D render, with the emoji as stand-in until the photo is ready */
  function icon(key, emoji) {
    const e = h('span', { class: 'e', text: emoji || '' }); const set = function (u) { e.textContent = ''; e.style.backgroundImage = 'url(' + u + ')'; e.classList.add('pic'); };
    if (key[0] === 'pose') { const d = cur(); photoOf('pose:' + key[1] + JSON.stringify([d.look, d.acc.head, d.acc.eyes, d.acc.neck]), { look: d.look, acc: d.acc, pose: key[1] }, set); }
    else photoOf('ico:' + key.join(':'), { make: function () { return key[0] === 'food' ? foodIcon(key[1]) : key[0] === 'acc' ? accIcon(key[1], key[2]) : window.Icons(key[1]); }, tilt: key[0] === 'acc' ? 0.1 : 0.32 }, set); return e;
  }
  function foodIcon(id) { const g = new T.Group(); if (id === 'kibble' || id === 'water' || id === 'milk') { const b = props.bowl.clone(); b.visible = true; b.position.set(0, 0, 0); while (b.children.length > 3) b.remove(b.children[b.children.length - 1]); g.add(b); const f = buildFood(id); f.position.y = 0.2; f.scale.setScalar(id === 'kibble' ? 1.2 : 1); g.add(f); } else g.add(buildFood(id)); return g; }
  function accIcon(slot, id) { const g = new T.Group(); ACCESSORIES[slot][id].build(g, {}); const o = new T.Group(); o.add(g); if (slot === 'neck') o.rotation.x = -0.7; if (slot === 'back') o.rotation.x = 0.9; return o; }
  function item(emoji, label, onClick, opts) {
    opts = opts || {};
    const b = h('button', { class: 'item' + (opts.on ? ' on' : '') + (opts.lock ? ' locked' : ''), on: { click: function () { initAudio(); onClick(); } } }, opts.k ? icon(opts.k, emoji) : h('span', { class: 'e', text: emoji }), h('span', { class: 'l', text: label }));
    if (opts.lock) b.append(h('span', { class: 'lock', text: '🔒 ' + opts.lock }));
    return b;
  }
  function tabs(list, curTab, onPick) {
    const box = $('#tabs'); box.textContent = ''; box.hidden = !list;
    (list || []).forEach(function (t) { box.append(h('button', { class: t === curTab ? 'on' : '', text: tr('tab_' + t), on: { click: function () { sfx.tap(); onPick(t); } } })); });
  }
  function buildTray() {
    const tray = $('#tray'), d = cur(), r = state.room; tray.textContent = ''; tabs(null);
    if (r === 'living') {
      tabs(['tricks', 'toys'], livingTab, function (t) { livingTab = t; buildTray(); });
      if (livingTab === 'tricks') TRICKS.forEach(function (t) { const locked = d.level < t[2]; tray.append(item(t[1], tr('t_' + t[0]), function () { locked ? (hint('h_locked', { l: t[2] }), sfx.tap()) : doTrick(t); }, { lock: locked ? t[2] : 0, k: ['pose', t[0]] })); });
      else { tray.append(item('🦴', tr('toy_bone'), playBone, { k: ['x', 'bone'] })); tray.append(item('🫧', tr('toy_bubbles'), blowBubbles, { k: ['x', 'bubbles'] })); }
    }
    if (r === 'kitchen') FOODS.forEach(function (f) { tray.append(item(f[1], tr('f_' + f[0]), function () { feed(f); }, { k: ['food', f[0]] })); });
    if (r === 'bath') [['soap', '🧼'], ['shower', '🚿'], ['towel', '🧺']].forEach(function (t) { tray.append(item(t[1], tr('tool_' + t[0]), function () { tool = t[0]; sfx.tap(); buildTray(); }, { on: tool === t[0], k: ['x', t[0]] })); });
    if (r === 'salon') {
      tray.append(item('🎨', tr('studio'), function () { sfx.pop(); studio(d.look, function () { save(); refreshHud(); }); }, { k: ['x', 'palette'] }));
      tabs(['care', 'head', 'eyes', 'neck', 'back'], salonTab, function (t) { salonTab = t; tool = t === 'care' ? 'brush' : 'hand'; buildTray(); });
      if (salonTab === 'care') tray.append(item('🪮', tr('tool_brush'), function () { tool = 'brush'; sfx.tap(); buildTray(); }, { on: tool === 'brush', k: ['x', 'brush'] }));
      else {
        tray.append(item('🚫', tr('none'), function () { wear(salonTab, null); }, { on: !d.acc[salonTab] }));
        Object.keys(ACCESSORIES[salonTab]).forEach(function (id) { tray.append(item(ACCESSORIES[salonTab][id].icon, '', function () { wear(salonTab, id); }, { on: d.acc[salonTab] === id, k: ['acc', salonTab, id] })); });
      }
    }
    if (r === 'park') {
      tray.append(item('🎾', tr('tool_ball'), function () { toy = 'ball'; sfx.tap(); hint('h_park'); buildTray(); }, { on: toy === 'ball', k: ['x', 'ball'] }));
      tray.append(item('🥏', tr('tool_frisbee'), function () { toy = 'frisbee'; sfx.tap(); hint('h_parkF'); buildTray(); }, { on: toy === 'frisbee', k: ['x', 'frisbee'] }));
      tray.append(item('🐾', tr('tool_walk'), function () { toy = 'walk'; sfx.tap(); hint('h_walk'); buildTray(); }, { on: toy === 'walk', k: ['x', 'paw'] }));
      tray.append(item(state.place === 'park' ? '🏖️' : '🌳', tr(state.place === 'park' ? 'go_beach' : 'go_park'), function () { state.place = state.place === 'park' ? 'beach' : 'park'; sfx.whoosh(); enterRoom('park', true); }, { k: ['x', state.place === 'park' ? 'umbrella' : 'tree'] }));
    }
    if (r === 'bedroom') tray.append(item(sleeping ? '☀️' : '🌙', tr(sleeping ? 'wake' : 'sleep'), toggleSleep, { on: sleeping, k: ['x', sleeping ? 'sun' : 'moon'] }));
  }

  /* ============ care actions ============ */
  function doTrick(t) {
    if (!ready()) return; tricking = true;
    const d = cur(); sfx.tap(); dog.face(0.25);
    if (t[0] === 'bark') { sfx.bark(pitch()); after(0.45, function () { sfx.bark(pitch()); }); }
    if (t[0] === 'spin' || t[0] === 'flip') sfx.whoosh();
    if (t[0] === 'dance') { [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4].forEach(function (w, i) { after(w, function () { tone([523, 659, 784, 659][i % 4], 0.18, 'square', 0.06); spawn(TEX.note, dog.root.position.x + (Math.random() - 0.5) * 1.6, 1.6, dog.root.position.z + 0.3, { vy: 0.7, life: 1.2, size: 0.3, wob: 3 }); }); }); }
    dog.play(t[0], t[3], function () {
      add('fun', 7); add('love', 3); add('energy', -1.5); d.n.tricks++; tricking = false; celebrate(5); dog.face(0.45);
    });
  }
  function playBone() {
    if (!ready()) return; seq = true;
    dog.mouthSlot.add(props.bone); props.bone.position.set(0, 0, 0.04); props.bone.rotation.set(0, 0, 0); props.bone.scale.setScalar(0.8); props.bone.visible = true;
    sfx.squeak(); dog.play('shake', 1.1, function () {
      sfx.squeak(); dog.play('happy', 0.84, function () { sfx.squeak(); dog.play('bow', 1.0, function () { props.bone.visible = false; scene.add(props.bone); seq = false; add('fun', 12); add('energy', -2); celebrate(4); }); });
    });
  }
  function blowBubbles() {
    sfx.whoosh(); hint('h_bubbles');
    const bm = new T.MeshStandardMaterial({ color: 0xbfe9ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.4 });
    for (let i = 0; i < 9; i++) {
      const m = new T.Mesh(SPH, bm), k = 0.13 + Math.random() * 0.1; m.scale.setScalar(k);
      m.position.set(rig.x + (Math.random() - 0.5) * 4.2, 0.3 + Math.random() * 0.6, rig.z + 0.6 + Math.random() * 1.2); scene.add(m);
      bubbles.push({ m: m, vy: 0.25 + Math.random() * 0.3, ph: Math.random() * 6, r: k });
    }
    if (!seq && !dog.busy()) dog.play('bark', 0.7); sfx.yip();
  }
  function popBubble(i) {
    const b = bubbles[i]; burst(TEX.bubble, b.m.position, 5, { size: 0.12, v: 1.6, vy: 0.2, life: 0.4, spread: 0.2 }); scene.remove(b.m); bubbles.splice(i, 1);
    sfx.pop(); add('fun', 3); gainXp(1); if (!seq && !dog.busy()) dog.play('happy', 0.42);
  }
  function feed(f) {
    if (!ready()) return; seq = true;
    const d = cur(), full = d.stats.food > 96, drink = f[0] === 'water' || f[0] === 'milk';
    while (props.foodSlot.children.length) props.foodSlot.remove(props.foodSlot.children[0]);
    const model = buildFood(f[0]); props.foodSlot.add(model); model.scale.setScalar(0.01); sfx.pop();
    let k = 0; const growIn = function () { k += 0.12; model.scale.setScalar(Math.min(1, k) * 1.25); if (k < 1) after(0.016, growIn); }; growIn();
    const bp = props.bowl.position, reach = 0.86 * dog.growth + 0.06, len = Math.hypot(bp.x + 0.35, bp.z);
    go(bp.x - (bp.x + 0.35) / len * reach, bp.z - bp.z / len * reach, 1.9, function () {
      dog.faceTo(bp.x, bp.z);
      for (let i = 0; i < 9; i++) after(0.25 + i * 0.24, function () {
        drink ? sfx.splash() : sfx.munch(); model.scale.multiplyScalar(0.84);
        burst(drink ? TEX.drop : TEX.dot, { x: bp.x, y: 0.4, z: bp.z }, 3, { size: 0.07, v: 1.4, vy: 1.2, g: 6, life: 0.5, spread: 0.2, color: drink ? 0xffffff : 0xc27a3e });
      });
      dog.play('eat', 2.5, function () {
        props.foodSlot.remove(model); add('food', f[2]); add('love', 2); add('clean', -1.5); add('energy', 2); d.n.meals++;
        if (full) hint('h_full');
        dog.play('happy', 0.84, function () { go(-0.35, 0, 1.8, function () { dog.face(0.45); seq = false; }, 'straight'); });
        celebrate(6); sfx.bark(pitch());
      });
    }, 'free');
  }
  function wear(slot, id) {
    const d = cur(); d.acc[slot] = id; dog.setAccessory(slot, id); sfx.sparkle();
    burst(TEX.star, dog.point(slot === 'head' || slot === 'eyes' ? 'head' : 'body', tmpV), 7, { size: 0.26 });
    if (!dog.busy()) dog.play(id ? 'spin' : 'tilt', id ? 1.0 : 0.8);
    if (id) { add('fun', 3); add('love', 2); gainXp(2); } buildTray(); save();
  }
  function toggleSleep() {
    if (seq) return; if (!sleeping && dog.hold !== 'lie') { seq = true; sfx.tap(); toBed(function () { seq = false; toggleSleep(); }); return; }
    sleeping = !sleeping; sfx.tap();
    if (sleeping) { worlds.dim(0.3, 0.33, 0.62); setLights('sleep'); dog.play('yawn', 1.4, null); dog.hold = 'sleep'; hint('h_sleep', null, true); }
    else { worlds.dim(1, 1, 1); setLights('bedroom'); dog.hold = 'lie'; dog.play('yawn', 1.5, function () { sfx.bark(pitch()); }); hint('h_bedroom'); gainXp(3); }
    buildTray();
  }
  function throwToy(x, z) {
    if (!ready()) return; seq = true;
    const d = cur(), isBall = toy === 'ball', obj = isBall ? props.ball : props.frisbee;
    { const q = worlds.route(0, 0.5, clamp(x, -4.4, 4.4), clamp(z, -6, 0.8), 0.35).pop(); x = q[0]; z = q[1]; }
    scene.add(obj); obj.visible = true; obj.scale.setScalar(isBall ? 0.16 : 1); if (!isBall) obj.scale.setScalar(1);
    const from = new T.Vector3(camera.position.x + 0.5, 1.0, camera.position.z - 1.6), to = new T.Vector3(x, isBall ? 0.16 : 0.95, z), dur = isBall ? 0.85 : 1.25;
    obj.userData.fly = { t: 0, dur: dur, from: from, to: to, arc: isBall ? 1.6 : 0.7, bounce: isBall };
    sfx.whoosh(); d.n.fetches++;
    let arrived = false, landed = false;
    const grab = function () {
      if (!arrived || !landed) return;
      const pickUp = function () {
        obj.userData.fly = null; dog.mouthSlot.add(obj); obj.position.set(0, isBall ? -0.02 : 0, isBall ? 0.1 : 0.12); obj.rotation.set(0, 0, 0);
        const inv = 1 / (dog.growth * dog.headScale); obj.scale.setScalar((isBall ? 0.15 : 0.85) * inv * 0.9); sfx.yip();
      };
      const bringBack = function () {
        go(0, 0.5, 4.2, function () {
          scene.add(obj); obj.position.set(0.5, isBall ? 0.16 : 0.03, 1.3); obj.scale.setScalar(isBall ? 0.16 : 1); obj.rotation.set(0, 0, 0); dog.face(0.3);
          add('fun', 13); add('energy', -4); add('clean', -2.5); add('love', 2); celebrate(7); sfx.bark(pitch());
          dog.play('happy', 0.84, function () { seq = false; obj.visible = false; if (cur().stats.energy < 30) hint('h_tired'); });
        });
      };
      if (isBall) { pickUp(); bringBack(); }
      else { after(0.3, pickUp); dog.play('jumpCatch', 0.7, bringBack); }
    };
    const off = isBall ? 0.75 * dog.growth : 0.6 * dog.growth, px = dog.root.position.x, pz = dog.root.position.z, len = Math.hypot(x - px, z - pz) || 1;
    go(x - (x - px) / len * off, z - (z - pz) / len * off, 4.6, function () { arrived = true; dog.faceTo(x, z); grab(); });
    after(isBall ? dur + 0.35 : dur - 0.35, function () { landed = true; grab(); });
  }

  /* rubbing the dog with the active tool */
  function rub(pt) {
    const d = cur();
    if (sleeping) return;
    if (tool === 'hand') {
      dog.petting = 0.7; add('love', 0.9); add('fun', 0.25); d.n.pets++;
      if (Math.random() < 0.45) { spawn(TEX.heart, pt.x + (Math.random() - 0.5) * 0.3, pt.y + 0.2, pt.z + 0.3, { vy: 0.9, life: 1, size: 0.26, wob: 3 }); sfx.heart(); }
      if (d.n.pets % 25 === 0) gainXp(3);
    } else if (tool === 'soap') {
      bath.foam = Math.min(1, bath.foam + 0.045); dog.setFoam(bath.foam); dog.petting = 0.4; sfx.scrub();
      spawn(TEX.bubble, pt.x, pt.y, pt.z + 0.3, { vx: (Math.random() - 0.5) * 0.8, vy: 0.5 + Math.random() * 0.5, life: 1.3, size: 0.12 + Math.random() * 0.12, wob: 2 });
      d.stats.clean = Math.max(d.stats.clean, Math.min(60, d.stats.clean + 1.5)); dog.setDirt(clamp((1 - bath.foam) * (70 - d.stats.clean) / 50, 0, 1));
      if (bath.foam >= 1 && bath.stage === 0) { bath.stage = 1; dog.setWet(0.5); tool = 'shower'; sfx.sparkle(); hint('h_bath1', null, true); buildTray(); }
    } else if (tool === 'shower') {
      if (bath.stage === 0 && bath.foam < 0.2) { hint('h_soapFirst'); return; }
      bath.foam = Math.max(0, bath.foam - 0.055); dog.setFoam(bath.foam); dog.setWet(1); sfx.splash(); dog.setDirt(0);
      for (let i = 0; i < 3; i++) spawn(TEX.drop, pt.x + (Math.random() - 0.5) * 0.7, pt.y + 1.1 + Math.random() * 0.4, pt.z + 0.2, { vy: -2.5, g: 5, life: 0.6, size: 0.1 });
      d.stats.clean = Math.max(d.stats.clean, Math.min(88, d.stats.clean + 2));
      if (bath.foam <= 0 && bath.stage <= 1) { bath.stage = 2; tool = 'towel'; sfx.sparkle(); hint('h_bath2', null, true); buildTray(); dog.play('shake', 0.9); burst(TEX.drop, dog.point('body', tmpV), 14, { size: 0.09, v: 3.5, vy: 1.5, g: 6, life: 0.6 }); }
    } else if (tool === 'towel') {
      if (bath.foam > 0.05) { hint('h_rinse'); return; }
      if (bath.stage < 2) { hint('h_soapFirst'); return; }
      bath.dry += 0.07; dog.setWet(Math.max(0, 1 - bath.dry)); dog.petting = 0.5; sfx.scrub();
      if (Math.random() < 0.5) spawn(TEX.star, pt.x, pt.y, pt.z + 0.3, { vy: 0.5, life: 0.8, size: 0.2 });
      if (bath.dry >= 1) { bath = { stage: 0, foam: 0, dry: 0 }; d.stats.clean = 100; add('love', 6); d.n.baths++; tool = 'soap'; hint('h_bathDone'); buildTray(); dog.play('shake', 0.8, function () { dog.play('bark', 0.7); sfx.bark(pitch()); }); celebrate(15); }
    } else if (tool === 'brush') {
      const was = d.brush; d.brush = Math.min(100, d.brush + 3); dog.setMess(clamp((70 - d.brush) / 50, 0, 1)); dog.petting = 0.6; sfx.scrub(); add('love', 0.5);
      if (Math.random() < 0.5) spawn(TEX.star, pt.x + (Math.random() - 0.5) * 0.3, pt.y, pt.z + 0.3, { vy: 0.6, life: 0.9, size: 0.2 });
      if (d.brush >= 100 && was < 100) { hint('h_brushDone'); add('clean', 5); dog.play('spin', 1.0); celebrate(10); }
    }
  }
  function tapDog() {
    if (sleeping || !ready()) return;
    sfx.bark(pitch()); dog.play(pick(['happy', 'bark', 'bow']), 0.84); add('fun', 1.5); add('love', 1);
    burst(TEX.heart, dog.point('head', tmpV), 2, { size: 0.26 });
  }

  /* ============ pointer ============ */
  const ray = new T.Raycaster(), ndc = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const TOOL_ICON = { hand: '✋', soap: '🧼', shower: '🚿', towel: '🧺', brush: '🪮' };
  let ptr = null;
  function setRay(e) { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
  function hitDog(e) { if (!dog) return null; setRay(e); const hit = ray.intersectObjects(dog.hits, false); return hit.length ? hit[0].point.clone() : null; }
  function moveCursor(e) { const c = $('#cursor'); c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }
  canvas.addEventListener('pointerdown', function (e) {
    if (mode !== 'game') return; initAudio();
    if (adv.active()) { adv.down(e); return; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    ptr = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), dist: 0, acc: 0, onDog: !!hitDog(e) };
    const c = $('#cursor'); c.textContent = TOOL_ICON[tool] || '✋'; c.style.display = 'block'; moveCursor(e);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (dog) { const r = canvas.getBoundingClientRect(); dog.lookX = clamp(((e.clientX - r.left) / r.width * 2 - 1) * 1.2, -1, 1); dog.lookY = clamp(-((e.clientY - r.top) / r.height * 2 - 1) - 0.1, -1, 1); }
    if (adv && adv.active()) { adv.moveP(e); return; }
    if (!ptr || mode !== 'game') return;
    const ex = e.clientX - ptr.x, dd = Math.hypot(ex, e.clientY - ptr.y); ptr.x = e.clientX; ptr.y = e.clientY; ptr.dist += dd; moveCursor(e);
    const pt = hitDog(e);
    if (pt && !seq) { ptr.acc += dd; if (ptr.acc > 24) { ptr.acc = 0; rub(pt); } }
    else if (!pt && !ptr.onDog && ptr.dist > 14) { rig.want = clamp(rig.want - ex * 0.0038, -0.5, 0.5); if (tool === 'hand') $('#cursor').style.display = 'none'; }
  });
  function endPtr(e) {
    if (adv.active()) { adv.up(e); return; }
    if (!ptr) return; $('#cursor').style.display = 'none';
    const quick = ptr.dist < 14 && performance.now() - ptr.t < 450, p = ptr; ptr = null;
    if (mode !== 'game' || !quick || e.type === 'pointercancel') return;
    /* bubbles first */
    for (let i = 0; i < bubbles.length; i++) {
      tmpV.copy(bubbles[i].m.position).project(camera); const r = canvas.getBoundingClientRect();
      if (Math.hypot((tmpV.x + 1) / 2 * r.width + r.left - e.clientX, (1 - tmpV.y) / 2 * r.height + r.top - e.clientY) < 56) { popBubble(i); return; }
    }
    if (p.onDog) { if (tool === 'hand' || state.room !== 'bath') tapDog(); else { const pt = hitDog(e); if (pt) rub(pt); } return; }
    setRay(e); const thing = sleeping ? null : worlds.tap(ray.ray); if (thing) { touchThing(thing); return; }
    const g = new T.Vector3(); if (!WALK[state.room] || !ray.ray.intersectPlane(plane, g)) return;
    if (state.room === 'park' && toy !== 'walk') throwToy(g.x, g.z); else walkTo(g.x, g.z);
  }
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);

  /* ============ thought bubble ============ */
  let thinkT = 6, thinkRoom = null;
  const NEED_ICON = { food: '🍖', fun: '🎾', clean: '🛁', energy: '💤', love: '💖' }, NEED_ROOM = { food: 'kitchen', fun: 'park', clean: 'bath', energy: 'bedroom', love: 'living' };
  function updateThink(dt) {
    const el = $('#think');
    if (mode !== 'game' || sleeping || seq || adv.active()) { el.hidden = true; return; }
    thinkT -= dt;
    if (thinkT <= 0) {
      if (el.hidden) {
        const s = cur().stats; let low = null;
        ['food', 'clean', 'energy', 'fun', 'love'].forEach(function (k) { if (s[k] < 42 && (!low || s[k] < s[low])) low = k; });
        if (low && NEED_ROOM[low] !== state.room) { el.textContent = NEED_ICON[low]; thinkRoom = NEED_ROOM[low]; el.hidden = false; thinkT = 5; sfx.yip(); } else thinkT = 5;
      } else { el.hidden = true; thinkT = 7; }
    }
    if (!el.hidden) {
      dog.point('head', tmpV); tmpV.y += 0.62 * dog.growth; tmpV.x += 0.45 * dog.growth; tmpV.project(camera);
      const r = canvas.getBoundingClientRect(); el.style.left = ((tmpV.x + 1) / 2 * r.width) + 'px'; el.style.top = ((1 - tmpV.y) / 2 * r.height) + 'px';
    }
  }
  $('#think').addEventListener('click', function () { initAudio(); $('#think').hidden = true; thinkT = 8; if (thinkRoom) enterRoom(thinkRoom); });

  /* ============ screens ============ */
  function show(id) { ['title', 'setup', 'adopt'].forEach(function (s) { $('#' + s).hidden = s !== id; }); $('#hud').hidden = id !== 'hud'; if (id !== 'hud') $('#think').hidden = true; }
  function applyLang() {
    document.documentElement.lang = state.lang;
    $('#tagline').textContent = tr('tagline'); $('#playBtn').textContent = tr('play'); $('#setupH').textContent = tr('setupH'); $('#playerName').placeholder = tr('namePh');
    $('#avatarH').textContent = tr('avatarH'); $('#setupNext').textContent = tr('next'); $('#adoptH').textContent = tr('adoptH'); $('#dogName').placeholder = tr('dogPh');
    $('#adoptBtn').textContent = tr('adopt'); $('#adoptBack').textContent = tr('back'); $('#customBtn').textContent = '🎨 ' + tr('custom');
    if (mode === 'adopt') showBreed(0);
    if (mode === 'game') { buildStats(); buildNav(); buildTray(); $('#hint').classList.add('off'); }
  }
  function toggleLang() { initAudio(); sfx.tap(); state.lang = state.lang === 'es' ? 'en' : 'es'; applyLang(); save(); }

  function goTitle() {
    mode = 'title'; camLook = 1.0; show('title'); setBg('park'); setLights('park'); resetWorld();
    const d = cur(); makeDog(d ? d.look : lookOf('golden'), d || null); dog.mood = 1; dog.autoIdle = true; dog.root.position.set(0, 0, 0);
    if (!d) dog.setGrowth(1.0, 1.2);
  }
  let pickedAvatar = 0;
  function goSetup() {
    mode = 'setup'; show('setup');
    const box = $('#avatars'); box.textContent = '';
    AVATARS.forEach(function (a, i) { box.append(h('button', { type: 'button', class: i === pickedAvatar ? 'on' : '', text: a, on: { click: function () { pickedAvatar = i; sfx.tap(); box.querySelectorAll('button').forEach(function (b, j) { b.classList.toggle('on', j === i); }); } } })); });
  }
  let breedIdx = 0, adoptLook = null;
  function goAdopt() {
    mode = 'adopt'; adoptLook = null; camLook = 0.05; show('adopt'); setBg('shelter'); setLights('def'); resetWorld(); $('#adoptBack').hidden = !state.dogs.length; $('#dogName').value = '';
    const dots = $('#breedDots'); dots.textContent = ''; BREED_KEYS.forEach(function () { dots.append(h('i')); });
    showBreed(0);
  }
  function showBreed(step) {
    breedIdx = (breedIdx + step + BREED_KEYS.length) % BREED_KEYS.length; const k = BREED_KEYS[breedIdx];
    if (dogKey !== k || step || !adoptLook) { adoptLook = lookOf(k); makeDog(adoptLook, null); dog.setGrowth(0.95, 1.22); dog.mood = 1; dog.autoIdle = true; dog.setAccessory('neck', 'red'); dog.root.position.set(0, 0, 0.3); dog.play('spin', 0.8); if (step) { sfx.pop(); after(0.3, function () { sfx.bark(1.5); }); } }
    $('#breedName').textContent = tr('b_' + k); $('#breedDesc').textContent = tr('d_' + k); $('#dogName').placeholder = k === 'boxer' ? 'Thor' : tr('dogPh');
    document.querySelectorAll('#breedDots i').forEach(function (d, i) { d.classList.toggle('on', i === breedIdx); });
  }
  function startGame(first) {
    mode = 'game'; camLook = camera.aspect < 1 ? 0.95 : 0.66; show('hud'); const d = cur(); makeDog(d.look, d); buildStats(); enterRoom(first ? 'living' : (state.room || 'living'), true);
  }

  /* modal */
  function openModal(cls) { const s = $('#sheet'); s.textContent = ''; s.className = 'card ' + (cls || ''); $('#modal').hidden = false; return s; }
  function closeModal() { $('#modal').hidden = true; }
  function certificate(d) {
    const s = openModal(); confetti(); sfx.level();
    s.append(h('h2', { text: tr('certH') }),
      h('div', { class: 'cert' }, h('p', { text: tr('certBy', { p: state.player.name }) }), h('div', { class: 'big', text: d.name }), h('p', { text: tr('b_' + d.breed) + ' · ' + new Date(d.born).toLocaleDateString(state.lang) }), h('p', { style: 'margin-top:10px;font-style:italic', text: tr('certPromise') })),
      h('button', { class: 'btn', text: tr('ok'), on: { click: function () { closeModal(); sfx.bark(pitch()); dog.play('happy', 1.26); } } }));
  }
  function kennel() {
    const s = openModal(), list = h('div', { class: 'doglist' });
    state.dogs.forEach(function (d, i) {
      const face = h('span', { class: 'face', text: '' }); portrait(d.look, d.acc, function (u) { face.style.background = 'url(' + u + ') center/cover #cdeaf5'; });
      list.append(h('button', { class: 'dogcard' + (i === state.cur ? ' on' : ''), on: { click: function () { state.cur = i; closeModal(); sfx.bark(pitch()); startGame(false); } } }, face, h('b', { text: d.name }), h('small', { text: tr('b_' + d.breed) }), h('small', { text: tr('lvl') + ' ' + d.level + ' · ' + tr('st_' + stageOf(d.level)) })));
    });
    const btns = h('div', { class: 'rowbtns' }, h('button', { class: 'btn ghost small', text: tr('close'), on: { click: closeModal } }));
    if (state.dogs.length < 8) btns.append(h('button', { class: 'btn small', text: tr('adoptMore'), on: { click: function () { closeModal(); goAdopt(); } } }));
    s.append(h('h2', { text: tr('myDogs') }), list, btns);
  }
  function profile() {
    const s = openModal(), d = cur(), days = Math.max(1, Math.ceil((Date.now() - state.player.created) / 864e5));
    const name = h('input', { class: 'field', id: 'profName', maxlength: '14', value: state.player.name, autocomplete: 'off' });
    const av = h('div', { class: 'avatars' }); let pa = state.player.avatar;
    AVATARS.forEach(function (a, i) { av.append(h('button', { type: 'button', class: i === pa ? 'on' : '', text: a, on: { click: function () { pa = i; av.querySelectorAll('button').forEach(function (b, j) { b.classList.toggle('on', j === i); }); } } })); });
    const tot = function (k) { return state.dogs.reduce(function (a, x) { return a + (x.n[k] || 0); }, 0); };
    const facts = h('div', { class: 'facts' });
    [['days', days], ['meals', tot('meals')], ['baths', tot('baths')], ['tricks', tot('tricks')], ['fetches', tot('fetches')], ['pets', tot('pets')]].forEach(function (f) { facts.append(h('div', {}, h('b', { text: String(f[1]) }), tr(f[0]))); });
    const row = h('div', { class: 'rowbtns' },
      h('button', { class: 'btn ghost small', text: tr('reset'), on: { click: function () {
        row.textContent = ''; row.append(h('p', { text: tr('resetAsk') }), h('button', { class: 'btn ghost small', text: tr('no'), on: { click: profile } }), h('button', { class: 'btn small', text: tr('yes'), on: { click: function () { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } state.player = null; state.dogs = []; state.cur = 0; closeModal(); goTitle(); } } }));
      } } }),
      h('button', { class: 'btn small', text: tr('save'), on: { click: function () { state.player.name = name.value.trim().slice(0, 14) || state.player.name; state.player.avatar = pa; save(); closeModal(); refreshHud(); } } }));
    s.append(h('h2', { text: tr('profile') }), name, av, facts, row); void d;
  }

  /* ============ design studio ============ */
  const OPT = { pattern: ['solid', 'spots', 'patches', 'saddle', 'tiger', 'galaxy', 'rainbow'], marks: ['none', 'soft', 'full', 'belly', 'mask', 'boxer'], ears: ['floppy', 'long', 'pointy', 'button'], tail: ['plume', 'long', 'curl', 'pom', 'nub'] };
  const ON = { solid: ['Liso', 'Solid'], spots: ['Manchas', 'Spots'], patches: ['Parches', 'Patches'], saddle: ['Lomo', 'Saddle'], tiger: ['Tigre', 'Tiger'], galaxy: ['Galaxia', 'Galaxy'], rainbow: ['Arcoíris', 'Rainbow'], none: ['Nada', 'None'], soft: ['Suave', 'Soft'], full: ['Cara y patas', 'Face and paws'], belly: ['Pancita', 'Belly'], mask: ['Antifaz', 'Mask'], boxer: ['Bóxer', 'Boxer'], floppy: ['Caídas', 'Floppy'], pointy: ['Puntiagudas', 'Pointy'], button: ['Dobladas', 'Folded'], plume: ['Pluma', 'Plume'], curl: ['Rosquilla', 'Donut'], pom: ['Pompón', 'Pompom'], nub: ['Cortita', 'Stubby'] };
  const longN = { ears: ['Larguísimas', 'Extra long'], tail: ['Larga', 'Long'] };
  const COATS = ['#dd9238', '#b8642a', '#7a4526', '#3a2620', '#26252b', '#7d8694', '#c9ced8', '#fbfaf8', '#f7d9a2', '#f2a6c4', '#ff5c8d', '#e23b3b', '#ff9a2e', '#ffd84a', '#7ed957', '#2fb38a', '#4fc6e8', '#3d7df0', '#8a6bf2', '#c77dff'];
  const EYES = ['#5a3216', '#2a1810', '#b8742a', '#3f9b4a', '#3fb4ff', '#1b5fd0', '#8a4df0', '#ff5cb0', '#e8b81a', '#e0402a'];
  const RANGE = [['leg', 0.16, 0.5, 'Patas', 'Legs'], ['chub', 0.85, 1.35, 'Gordito', 'Chubby'], ['snout', 0.05, 0.75, 'Hocico', 'Snout'], ['earSize', 0.7, 1.4, 'Orejas', 'Ears'], ['fur', 0.1, 1.1, 'Pelito', 'Fluff'], ['curl', 0, 1, 'Rizos', 'Curls'], ['jowl', 0, 1, 'Cachetes', 'Jowls']];
  let stTab = 'color';
  function L2(a) { return state.lang === 'es' ? a[0] : a[1]; }
  function studio(look, onDone) {
    const box = $('#studio'), body = h('div', { class: 'stbody' }); box.textContent = ''; box.hidden = false; $('#hud').classList.add('dim'); if (mode === 'adopt') $('#adopt').hidden = true; const camWas = camLook; let timer = 0;
    camLook = camera.aspect < 1 ? 0.0 : 0.85; camSide = camera.aspect < 1 ? 0 : 0.95; studioOn = true;
    const apply = function (soon) { clearTimeout(timer); timer = setTimeout(function () { dog.setLook(Object.assign({}, look)); if (!dog.busy()) dog.play(pick(['tilt', 'shake', 'happy']), 0.84); burst(TEX.star, dog.point('body', tmpV), 6, { size: 0.25 }); }, soon ? 0 : 140); };
    const sw = function (key, list, label) { const r = h('div', { class: 'swatches' }); list.forEach(function (c) { r.append(h('button', { class: look[key] === c ? 'on' : '', 'aria-label': c, style: 'background:' + c, on: { click: function () { look[key] = c; sfx.tap(); apply(true); draw(); } } })); }); body.append(h('h3', { text: label }), r); };
    const chips = function (key, label) { const r = h('div', { class: 'chips' }); OPT[key].forEach(function (o) { r.append(h('button', { class: look[key] === o ? 'on' : '', text: L2(o === 'long' ? longN[key] : ON[o]), on: { click: function () { look[key] = o; sfx.tap(); apply(true); draw(); } } })); }); body.append(h('h3', { text: label }), r); };
    const T3 = { color: ['🎨 Color', '🎨 Color'], shape: ['📏 Forma', '📏 Shape'], magic: ['🦄 Ideas', '🦄 Ideas'] };
    const tabsEl = h('div', { class: 'hubtabs' });
    function draw() {
      const top = body.scrollTop; body.textContent = ''; tabsEl.textContent = ''; for (const k in T3) tabsEl.append(h('button', { class: k === stTab ? 'on' : '', text: L2(T3[k]), on: { click: function () { stTab = k; sfx.tap(); draw(); body.scrollTop = 0; } } }));
      if (stTab === 'color') { sw('main', COATS, L2(['Pelo principal', 'Main coat'])); sw('sec', COATS, L2(['Pancita y patas', 'Belly and paws'])); sw('acc', COATS, L2(['Orejas y manchas', 'Ears and spots'])); sw('eye', EYES, L2(['Ojos', 'Eyes'])); chips('pattern', L2(['Diseño', 'Pattern'])); chips('marks', L2(['Marcas', 'Markings'])); }
      if (stTab === 'shape') { chips('ears', L2(['Orejas', 'Ears'])); chips('tail', L2(['Cola', 'Tail'])); RANGE.forEach(function (q) { const i = h('input', { type: 'range', id: 'rg_' + q[0], min: q[1], max: q[2], step: 0.01, value: look[q[0]], 'aria-label': L2([q[3], q[4]]) }); i.addEventListener('input', function () { look[q[0]] = +i.value; apply(); }); body.append(h('label', { class: 'slider' }, h('b', { text: L2([q[3], q[4]]) }), i)); }); }
      if (stTab === 'magic') {
        const IDEAS = [['🦄', { main: '#fbe9f6', sec: '#ffffff', acc: '#ff9ad0', eye: '#8a4df0', pattern: 'solid', marks: 'soft', tail: 'plume', fur: 1 }], ['🌈', { pattern: 'rainbow', sec: '#ffffff', acc: '#ffffff', marks: 'belly', fur: 0.9 }], ['🌌', { pattern: 'galaxy', main: '#3a2a86', sec: '#ff8fd8', acc: '#1a1450', eye: '#ff5cb0', marks: 'soft' }], ['🐯', { pattern: 'tiger', main: '#f08a24', sec: '#fff1dc', acc: '#2a1c18', marks: 'full', ears: 'button' }], ['🧊', { main: '#a9dcff', sec: '#ffffff', acc: '#4fa6e8', eye: '#1b5fd0', pattern: 'solid', marks: 'full', fur: 0.9 }], ['🍓', { main: '#ff7f9e', sec: '#ffe3ea', acc: '#e23b3b', pattern: 'spots', marks: 'none' }], ['🐼', { main: '#fbfaf8', sec: '#ffffff', acc: '#26252b', pattern: 'patches', marks: 'mask', ears: 'button', chub: 1.3, fur: 0.7 }], ['🍀', { main: '#7ed957', sec: '#f4ffd8', acc: '#2fb38a', eye: '#e8b81a', pattern: 'patches', marks: 'belly' }], ['🐭', { leg: 0.17, chub: 1.3, snout: 0.25, earSize: 1.4, main: '#c9ced8', sec: '#ffffff', acc: '#f2a6c4', eye: '#2a1810', pattern: 'solid', marks: 'belly', ears: 'button', tail: 'long', fur: 0.6 }]];
        const g = h('div', { class: 'ideas' }); IDEAS.forEach(function (q) { g.append(h('button', { text: q[0], on: { click: function () { Object.assign(look, q[1]); sfx.sparkle(); apply(true); } } })); });
        g.append(h('button', { class: 'wideb', text: '🎲 ' + tr('surprise'), on: { click: function () { look.main = pick(COATS); look.sec = pick(COATS); look.acc = pick(COATS); look.eye = pick(EYES); for (const k in OPT) look[k] = pick(OPT[k]); RANGE.forEach(function (q) { look[q[0]] = q[1] + Math.random() * (q[2] - q[1]); }); look.curl = Math.random() < 0.25 ? 1 : 0; sfx.sparkle(); apply(true); } } }), h('button', { class: 'wideb', text: '↩️ ' + tr('original'), on: { click: function () { Object.assign(look, LOOKS[look.breed]); sfx.pop(); apply(true); } } })); body.append(g);
      }
      body.scrollTop = top;
    }
    draw();
    box.append(tabsEl, body, h('button', { class: 'btn', text: tr('ready'), on: { click: function () { box.hidden = true; $('#hud').classList.remove('dim'); camLook = camWas; camSide = 0; studioOn = false; if (mode === 'adopt') $('#adopt').hidden = false; sfx.win(); clearTimeout(timer); dog.setLook(Object.assign({}, look)); if (!dog.busy()) dog.play('spin', 1); onDone(); } } }));
  }

  /* ============ portraits: photos of any dog, one per frame at most ============ */
  const photos = {}, photoQ = [], photoRT = {};
  function photoOf(k, job, cb) { if (photos[k]) { cb(photos[k]); return; } const w = photoQ.filter(function (q) { return q.k === k; })[0]; if (w) w.cb.push(cb); else photoQ.push(Object.assign({ k: k, cb: [cb] }, job)); }
  function portrait(look, acc, cb) { photoOf('p:' + JSON.stringify([look, acc && [acc.head, acc.eyes, acc.neck]]), { look: look, acc: acc || {} }, cb); }
  let model = null, modelKey = '', studioSet = null;
  function takePhoto() {
    const q = photoQ.shift(); if (!q) return; const N = q.look && !q.pose ? 256 : 160;
    if (!studioSet) { const sc = new T.Scene(), c = new T.PerspectiveCamera(24, 1, 0.1, 40); sc.environment = scene.environment; sc.add(new T.HemisphereLight(0xffffff, 0xb89080, 0.38)); const l = new T.DirectionalLight(0xfff0dc, 0.72); l.position.set(2, 4, 5); sc.add(l); const r2 = new T.DirectionalLight(0xffd0ee, 0.35); r2.position.set(-4, 3, -4); sc.add(r2); studioSet = { sc: sc, c: c }; }
    const sc = studioSet.sc, c = studioSet.c; let obj;
    if (q.look) {
      const mk = JSON.stringify(q.look); if (mk !== modelKey) { if (model) model.dispose(); model = new Dog(q.look, { shells: 8, cell: 0.03 }); modelKey = mk; model.mood = 0.9; model.setGrowth(1, 1.18); }
      const p = model; obj = p.root; ['head', 'eyes', 'neck'].forEach(function (s) { p.setAccessory(s, q.acc[s] || null); }); sc.add(obj); p.yaw = p.targetYaw = q.pose ? 0.7 : 0.32; const dur = { flip: 1.3, roll: 1.7, spin: 1.2, bark: 1 }[q.pose] || 3, at = { flip: 0.6, roll: 0.85, spin: 0.35, bark: 0.1, playdead: 1.4 }[q.pose] || 0.9; p.t = 10; p.play(q.pose || 'idle', q.pose ? dur : 0); p.actionStart = 10 - at; p.blink = 2; for (let i = 0; i < 40; i++) { p.t = 10; p.update(0.0001 + (i ? 0 : 0.02)); for (const k in p.P) p.S[k] = k === 'eye' && q.pose !== 'playdead' ? 1 : p.P[k]; if (i > 2) break; } p.t = 10; p.update(0.0001); p.blobs.forEach(function (b) { b.visible = false; });
      if (q.pose) { const y = q.pose === 'flip' ? 1.35 : q.pose === 'dance' ? 0.72 : 0.55; c.position.set(0, y + 0.6, 7.2); c.lookAt(0, y, 0); } else { const hy = p.A.hy; c.position.set(0.1, hy + 0.12, 3.7); c.lookAt(0.12, hy + 0.02, 0.3); }
    } else {
      obj = q.make(); const w = new T.Group(); w.add(obj); w.rotation.y = -0.45; sc.add(w); w.updateMatrixWorld(true); const bs = new T.Box3().setFromObject(w), ce = bs.getCenter(new T.Vector3()), sz = bs.getSize(new T.Vector3()).length(); const D = sz * 1.42 + 0.05; c.position.set(ce.x, ce.y + Math.sin(q.tilt) * D * 1.4, ce.z + Math.cos(q.tilt) * D * 1.4); c.lookAt(ce); obj = w;
    }
    const rt = photoRT[N] || (photoRT[N] = new T.WebGLRenderTarget(N * 2, N * 2)); rt.texture.encoding = T.sRGBEncoding; const W = N * 2; c.updateProjectionMatrix(); renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, c); const buf = new Uint8Array(W * W * 4); renderer.readRenderTargetPixels(rt, 0, 0, W, W, buf); renderer.setRenderTarget(null); sc.remove(obj);
    const cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'), im = x.createImageData(W, W); for (let y = 0; y < W; y++) im.data.set(buf.subarray((W - 1 - y) * W * 4, (W - y) * W * 4), y * W * 4); x.putImageData(im, 0, 0);
    let x0 = 0, y0 = 0, side = W;
    if (N === 160) { let a = W, b = W, c1 = 0, d1 = 0; for (let y = 0; y < W; y += 2) for (let xx = 0; xx < W; xx += 2) if (im.data[(y * W + xx) * 4 + 3] > 40) { if (xx < a) a = xx; if (xx > c1) c1 = xx; if (y < b) b = y; if (y > d1) d1 = y; } if (c1 > a) { side = Math.max(c1 - a, d1 - b) + 12; x0 = (a + c1) / 2 - side / 2; y0 = (b + d1) / 2 - side / 2; } }
    const o = document.createElement('canvas'); o.width = o.height = N; const ox = o.getContext('2d'); ox.imageSmoothingQuality = 'high'; ox.drawImage(cv, x0, y0, side, side, 0, 0, N, N); const u = o.toDataURL('image/png'); photos[q.k] = u; q.cb.forEach(function (f) { f(u); });
  }

  /* ============ toolbox for adventures.js ============ */
  function starGeo(r) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const k = i % 2 ? r * 0.5 : r, a = Math.PI / 2 + i * Math.PI / 5; if (i) s.lineTo(Math.cos(a) * k, Math.sin(a) * k); else s.moveTo(Math.cos(a) * k, Math.sin(a) * k); } const g = new T.ExtrudeGeometry(s, { depth: r * 0.25, bevelEnabled: true, bevelSize: r * 0.12, bevelThickness: r * 0.12, bevelSegments: 2 }); g.translate(0, 0, -r * 0.12); return g; }
  adv = window.Adventures({
    L: function (a, b) { return state.lang === 'es' ? a : b; }, h: h, scene: scene, camera: camera, after: after, sfx: sfx, banner: banner, confetti: confetti, add: add, gainXp: gainXp, save: save, closeModal: closeModal, modal: openModal, portrait: portrait, starGeo: starGeo, emoji: emojiTex, options: OPT,
    dog: function () { return dog; }, cur: cur, friends: function () { return state.friends; }, growthFor: function (l) { return STAGES[stageOf(l)].scale; }, music: function (m) { audio.mode = m; },
    boneMesh: function (c) { const g = props.bone.clone(); g.visible = true; g.traverse(function (o) { if (o.isMesh) o.material = M(c, 0.4); }); return g; },
    burst: function (k, p, n, o) { burst(TEX[k], p, Math.round(n), o); }, dust: function (p) { burst(TEX.dot, { x: p.x, y: 0.06, z: p.z - 0.1 }, 2, { size: 0.13, v: 1.2, vy: 0.3, color: 0xe8d2a8, life: 0.45, spread: 0.3 }); }, wind: function (d, v) { d.U.uWind.value.z = -Math.min(0.75, v * 0.05); },
    bark: function (d) { sfx.bark(d === dog ? pitch() : 0.9); }, dirty: function () { const s = cur().stats; s.clean = Math.max(20, s.clean - 6); dog.setDirt(clamp((70 - s.clean) / 50, 0, 1)); },
    spawnDog: function (r, g) { const d = new Dog(r.look, { shells: 12 }); d.setQuality(quality); d.setGrowth(g, 1.14); for (const s in r.acc) d.setAccessory(s, r.acc[s]); d.mood = 0.9; return d; },
    enterAdventure: function (bg, lights) { resetWorld(); $('#hud').hidden = true; $('#think').hidden = true; setBg(bg); rig.x = rig.z = 0; setLights(lights); applyLook(cur()); },
    home: function () { show('hud'); enterRoom(state.room, true); resize(); },
  });

  /* wiring */
  $('#customBtn').addEventListener('click', function () { initAudio(); sfx.pop(); studio(adoptLook, function () {}); });
  $('#playBtn').addEventListener('click', function () { initAudio(); sfx.pop(); if (!state.player) goSetup(); else if (!state.dogs.length) goAdopt(); else startGame(false); });
  $('#titleLang').addEventListener('click', toggleLang); $('#langBtn').addEventListener('click', toggleLang);
  $('#titleSound').addEventListener('click', function () { initAudio(); setSound(!state.sound); }); $('#soundBtn').addEventListener('click', function () { initAudio(); setSound(!state.sound); });
  $('#setupForm').addEventListener('submit', function (e) {
    e.preventDefault(); initAudio(); const n = $('#playerName').value.trim().slice(0, 14);
    if (!n) { $('#playerName').focus(); return; }
    state.player = { name: n, avatar: pickedAvatar, created: Date.now() }; $('#playerName').blur(); sfx.win(); save(); goAdopt();
  });
  $('#prevBreed').addEventListener('click', function () { initAudio(); showBreed(-1); }); $('#nextBreed').addEventListener('click', function () { initAudio(); showBreed(1); });
  $('#randName').addEventListener('click', function () { sfx.tap(); $('#dogName').value = pick(tr('names')); });
  $('#adoptBack').addEventListener('click', function () { startGame(false); });
  $('#adoptForm').addEventListener('submit', function (e) {
    e.preventDefault(); initAudio(); const n = $('#dogName').value.trim().slice(0, 12) || (BREED_KEYS[breedIdx] === 'boxer' ? 'Thor' : pick(tr('names'))); $('#dogName').blur();
    const d = newDog(BREED_KEYS[breedIdx], n); d.look = Object.assign({}, adoptLook); upgrade(d); state.dogs.push(d); state.cur = state.dogs.length - 1; save(); startGame(true); certificate(d);
  });
  $('#playerChip').addEventListener('click', function () { initAudio(); sfx.tap(); profile(); });
  $('#dogChip').addEventListener('click', function () { initAudio(); sfx.tap(); kennel(); });
  $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal' && !$('#sheet .cert')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (adv.active() && $('#modal').hidden && adv.key(e)) { e.preventDefault(); return; } if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });

  /* ============ loop ============ */
  let last = performance.now(), tick = 0, zz = 0, fpsT = 0, fpsN = 0, settle = 1, frameN = 0, moteT = 0;
  function frame(tm) {
    requestAnimationFrame(frame);
    const raw = (tm - last) / 1000, dt = Math.min(0.05, raw); last = tm; now += dt;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) { const f = timers[i].fn; timers.splice(i, 1); f(); }
    if (dog) {
      if (mode === 'game' && cur()) dog.mood = mood();
      dog.update(dt);
    }
    /* flying toys */
    [props.ball, props.frisbee].forEach(function (o) {
      const f = o.userData.fly; if (!f) return; f.t += dt; const u = Math.min(1, f.t / f.dur);
      o.position.lerpVectors(f.from, f.to, u); o.position.y += Math.sin(u * Math.PI) * f.arc;
      if (f.bounce && u >= 1) o.position.y = f.to.y + Math.abs(Math.sin((f.t - f.dur) * 9)) * 0.25 * Math.exp(-(f.t - f.dur) * 3);
      if (o === props.frisbee) o.rotation.y += dt * 14; else o.rotation.x += dt * 9;
    });
    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.m.position.y += b.vy * dt; b.m.position.x += Math.sin(now * 1.5 + b.ph) * 0.25 * dt; if (b.m.position.y > 3.6) { scene.remove(b.m); bubbles.splice(i, 1); } }
    if (props.tub.visible) { props.duck.position.y = 0.42 + Math.sin(now * 2) * 0.02; props.duck.rotation.z = Math.sin(now * 1.6) * 0.12; }
    if (mode === 'game' && cur() && !adv.active()) {
      const d = cur(), s = d.stats;
      if (sleeping) { s.energy = Math.min(100, s.energy + dt * 5); zz -= dt; if (zz <= 0) { zz = 1.5; const p = dog.point('head', tmpV); spawn(TEX.zzz, p.x + 0.3, p.y + 0.3, p.z, { vx: 0.2, vy: 0.4, life: 2, size: 0.3, grow: 0.6, wob: 2 }); sfx.snore(); if (s.energy >= 100) gainXp(1); } }
      tick += dt;
      if (tick >= 1) {
        tick = 0; const dec = function (k, v) { if (s[k] > 20) s[k] = Math.max(20, s[k] - v); };
        dec('food', 0.07); dec('fun', 0.06); dec('clean', 0.035); dec('love', 0.04); if (!sleeping) dec('energy', 0.04); if (d.brush > 15) d.brush -= 0.06;
        if (state.room !== 'bath') dog.setDirt(clamp((70 - s.clean) / 50, 0, 1));
        dog.setMess(clamp((70 - d.brush) / 50, 0, 1)); refreshHud();
        if (Math.floor(now) % 6 === 0) save();
      }
      updateThink(dt);
    }
    if (mode !== 'boot' && !(adv.active() && !scene.background === false) && (moteT -= dt) < 0) { moteT = 0.22; const night = /bedroom|sky|arena/.test(bgNow); spawn(TEX.spark, rig.x + (Math.random() - 0.5) * 7, 0.2 + Math.random() * 2.6, rig.z - 1.5 + Math.random() * 3, { vx: 0.08, vy: 0.08 + Math.random() * 0.1, life: 4, size: 0.035 + Math.random() * 0.05, wob: 1, color: night ? 0xffd98a : 0xfff4d0 }); }
    updateParts(dt);
    if (adv.active()) adv.update(dt);
    else { if (mode === 'game') wander(dt); placeCam(dt); }
    worlds.update(dt, now);
    /* keep it smooth on older tablets: thin the fur, then the pixels */
    if (raw < 0.2) { fpsT += raw; fpsN++; if (fpsT > 3) { const f = fpsN / fpsT; fpsT = fpsN = 0; if (f < 40 && settle-- <= 0) { if (quality < 3) { quality++; dog.setQuality(quality); } else if (dprCap > 1) { dprCap = Math.max(1, dprCap - 0.5); resize(); } settle = 1; } } }
    if (photoQ.length && (frameN++ % 3) === 0) takePhoto();
    renderer.render(scene, camera);
  }

  /* ============ boot ============ */
  function start(hot) {
    load(hot); resize(); applyLang(); setSound(state.sound); goTitle();
    requestAnimationFrame(frame);
    const off = function () { const l = $('#loading'); if (!l) return; l.style.opacity = 0; setTimeout(function () { l.remove(); }, 500); }; worlds.now().ready.then(function () { requestAnimationFrame(function () { requestAnimationFrame(off); }); });
    /* fetch the baked light early, then build the room the player will see first */
    setTimeout(function () { worlds.prefetch(['living', 'shelter', 'kitchen', 'bath', 'bedroom', 'salon', 'beach', 'camp', 'sky', 'arena']); setTimeout(function () { worlds.build(state.dogs.length ? ({ park: state.place }[state.room] || state.room || 'living') : 'shelter'); }, 900); }, 600);
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return state; });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
