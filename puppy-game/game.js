/* game.js: Patitas Felices. State, rooms, care actions, UI. Needs THREE and dog.js. */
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
      b_golden: 'Golden Retriever', d_golden: 'Dulce, juguetón y siempre feliz.', b_corgi: 'Corgi', d_corgi: 'Patitas cortas y un corazón enorme.',
      b_dalmatian: 'Dálmata', d_dalmatian: 'Lleno de manchas y de energía.', b_husky: 'Husky', d_husky: 'Ojos azules y muy aventurero.',
      b_pug: 'Pug', d_pug: 'Chiquito, dormilón y muy gracioso.', b_poodle: 'Poodle', d_poodle: 'Esponjoso como una nube.',
      b_shiba: 'Shiba Inu', d_shiba: 'Curioso y con cola de rosquilla.', b_beagle: 'Beagle', d_beagle: 'Gran olfato, le encanta explorar.',
      r_living: 'Sala', r_kitchen: 'Cocina', r_bath: 'Baño', r_salon: 'Salón', r_park: 'Paseo', r_bedroom: 'Cuarto',
      s_food: 'Comida', s_fun: 'Diversión', s_clean: 'Limpieza', s_energy: 'Energía', s_love: 'Amor',
      st_0: 'Cachorro', st_1: 'Jovencito', st_2: 'Adulto', lvl: 'Nivel',
      h_living: 'Acaricia a {n} con tu dedo o enséñale un truco', h_kitchen: '¿Qué quiere comer {n}?', h_bath0: 'Frota a {n} con el jabón', h_bath1: '¡Cuánta espuma! Ahora enjuaga con la ducha',
      h_bath2: 'Seca a {n} con la toalla', h_bathDone: '¡{n} quedó brillando!', h_salon: 'Cepilla a {n} o pruébale ropa', h_brushDone: '¡Qué elegante se ve {n}!',
      h_park: 'Toca el suelo para lanzar la pelota', h_parkF: 'Toca el suelo para lanzar el frisbee', h_bedroom: '¿{n} tiene sueño? Apaga la luz', h_sleep: 'Shhh... {n} está durmiendo',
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
      b_golden: 'Golden Retriever', d_golden: 'Sweet, playful and always happy.', b_corgi: 'Corgi', d_corgi: 'Short legs and a huge heart.',
      b_dalmatian: 'Dalmatian', d_dalmatian: 'Full of spots and energy.', b_husky: 'Husky', d_husky: 'Blue eyes and a love for adventure.',
      b_pug: 'Pug', d_pug: 'Tiny, sleepy and very funny.', b_poodle: 'Poodle', d_poodle: 'Fluffy like a cloud.',
      b_shiba: 'Shiba Inu', d_shiba: 'Curious, with a donut tail.', b_beagle: 'Beagle', d_beagle: 'Great nose, loves to explore.',
      r_living: 'Home', r_kitchen: 'Kitchen', r_bath: 'Bath', r_salon: 'Salon', r_park: 'Walk', r_bedroom: 'Bedroom',
      s_food: 'Food', s_fun: 'Fun', s_clean: 'Clean', s_energy: 'Energy', s_love: 'Love',
      st_0: 'Puppy', st_1: 'Junior', st_2: 'Grown-up', lvl: 'Level',
      h_living: 'Pet {n} with your finger or teach a trick', h_kitchen: 'What does {n} want to eat?', h_bath0: 'Rub {n} with the soap', h_bath1: 'So much foam! Now rinse with the shower',
      h_bath2: 'Dry {n} with the towel', h_bathDone: '{n} is sparkling clean!', h_salon: 'Brush {n} or try some clothes', h_brushDone: '{n} looks so fancy!',
      h_park: 'Tap the ground to throw the ball', h_parkF: 'Tap the ground to throw the frisbee', h_bedroom: 'Is {n} sleepy? Turn off the light', h_sleep: 'Shhh... {n} is sleeping',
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
  const BREED_KEYS = ['golden', 'corgi', 'dalmatian', 'husky', 'pug', 'poodle', 'shiba', 'beagle'];
  const AVATARS = ['🦄', '🐱', '🦊', '🐼', '🐰', '🦋', '🌈', '⭐', '🐸', '🦁', '🐙', '🌸'];
  const STATS = [['food', '🍖', '#ff9f43'], ['fun', '🎾', '#4fcf86'], ['clean', '🫧', '#4fbff5'], ['energy', '💤', '#8a6bf2'], ['love', '💖', '#ff5c8d']];
  const ROOMS = [
    { id: 'living', icon: '🛋️', bg: 'living', need: 'love' }, { id: 'kitchen', icon: '🍖', bg: 'kitchen', need: 'food' }, { id: 'bath', icon: '🛁', bg: 'bath', need: 'clean' },
    { id: 'salon', icon: '🎀', bg: 'salon' }, { id: 'park', icon: '🌳', bg: 'park', need: 'fun' }, { id: 'bedroom', icon: '🌙', bg: 'bedroom', need: 'energy' },
  ];
  const FOODS = [['kibble', '🥣', 16], ['bone', '🦴', 12], ['meat', '🍗', 22], ['steak', '🥩', 25], ['carrot', '🥕', 12], ['apple', '🍎', 12], ['cheese', '🧀', 14], ['cookie', '🍪', 10], ['cupcake', '🧁', 14], ['melon', '🍉', 12], ['water', '💧', 8], ['milk', '🥛', 10]];
  const TRICKS = [['sit', '🐕', 1, 2.2], ['bark', '🗣️', 1, 1.0], ['paw', '🐾', 1, 2.2], ['spin', '🌀', 2, 1.2], ['bow', '🙇', 2, 1.6], ['roll', '🔄', 3, 1.7], ['dance', '💃', 4, 3.2], ['playdead', '😴', 5, 3.0], ['flip', '🤸', 6, 1.3]];
  const STAGES = [{ scale: 0.68, head: 1.16 }, { scale: 0.84, head: 1.08 }, { scale: 1, head: 1 }];
  const stageOf = function (lvl) { return lvl < 3 ? 0 : lvl < 6 ? 1 : 2; };
  const xpNeed = function (lvl) { return 22 + lvl * 14; };
  const SAVE_KEY = 'patitas.v1';

  let state = { v: 1, lang: 'es', sound: true, player: null, dogs: [], cur: 0, room: 'living', place: 'park', last: Date.now() };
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
      state.dogs.forEach(function (d) {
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
    yip: function () { tone(880, 0.09, 'sawtooth', 0.08, 0, 600); },
  };
  function startMusic() {
    const chords = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]];
    const mel = [784, 0, 659, 784, 880, 0, 784, 659, 523, 0, 587, 659, 587, 0, 0, 0, 698, 0, 659, 698, 784, 0, 698, 587, 494, 0, 523, 587, 523, 0, 0, 0];
    audio.musicTimer = setInterval(function () {
      if (!audio.ac || audio.ac.state !== 'running' || !state.sound) return;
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
  renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  const hemi = new T.HemisphereLight(0xffffff, 0xffd9b8, 0.52); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff4e0, 0.72); sun.position.set(3.5, 7, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -5; sun.shadow.camera.right = 5; sun.shadow.camera.top = 5; sun.shadow.camera.bottom = -5; sun.shadow.camera.far = 25; sun.shadow.radius = 5; sun.shadow.bias = -0.0015;
  scene.add(sun);
  const rim = new T.DirectionalLight(0xffc9e6, 0.28); rim.position.set(-4, 4, -5); scene.add(rim);
  const ground = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.3 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const LIGHTS = { def: [0xffffff, 0xffd9b8, 0.52, 0xfff4e0, 0.72], bedroom: [0xb9b4ff, 0x40306a, 0.45, 0xffd9a0, 0.42], sleep: [0x7f86e8, 0x1c1840, 0.3, 0x8ea0ff, 0.2], park: [0xffffff, 0xbfe8a0, 0.55, 0xfff6d8, 0.8], salon: [0xffffff, 0xf0c8ff, 0.55, 0xffffff, 0.68] };
  function setLights(k) { const L = LIGHTS[k] || LIGHTS.def; hemi.color.setHex(L[0]); hemi.groundColor.setHex(L[1]); hemi.intensity = L[2]; sun.color.setHex(L[3]); sun.intensity = L[4]; }
  let camDist = 7.4, camLook = 0.85, camLookNow = 0.85;
  function resize() {
    const w = canvas.clientWidth, hgt = canvas.clientHeight; if (!w || !hgt) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, hgt, false);
    camera.aspect = w / hgt; camDist = 7.4 * Math.max(1, Math.pow(1.15 / camera.aspect, 0.75));
    camera.position.set(0, 1.7, camDist); camera.lookAt(0, camLookNow, 0); camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  function M(c, r) { return new T.MeshStandardMaterial({ color: c, roughness: r === undefined ? 0.7 : r }); }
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
    const br = mk(new T.TorusGeometry(1.0, 0.2, 12, 36, Math.PI * 1.45), M(0x8a6bf2, 0.9), 0, 0.2, -0.05); br.rotation.x = Math.PI / 2; br.rotation.z = -Math.PI * 0.225 - Math.PI; br.scale.set(1.12, 0.92, 1); bed.add(br);
    props.bed = bed;
    /* salon podium */
    const pod = new T.Group(); const pd = mk(new T.CylinderGeometry(1.15, 1.25, 0.14, 40), M(0xff9ec4, 0.5), 0, 0.07, 0); pd.receiveShadow = true; pod.add(pd);
    const pr = mk(new T.TorusGeometry(1.2, 0.04, 8, 40), new T.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.3, metalness: 0.6 }), 0, 0.03, 0); pr.rotation.x = Math.PI / 2; pod.add(pr);
    props.podium = pod;
    /* toys */
    props.ball = sp(M(0xc8f03c, 0.9), 0.14, 0.14, 0.14); const seam = mk(new T.TorusGeometry(1, 0.08, 6, 20), M(0xffffff)); seam.rotation.x = 1; props.ball.add(seam);
    const fr = new T.Group(); fr.add(mk(new T.CylinderGeometry(0.26, 0.28, 0.035, 26), M(0xff5c8d, 0.4))); const frr = mk(new T.TorusGeometry(0.26, 0.03, 8, 26), M(0xffc843, 0.4)); frr.rotation.x = Math.PI / 2; fr.add(frr); props.frisbee = fr;
    const bone = new T.Group(), bm = M(0x4fbff5, 0.5); const stick = mk(new T.CylinderGeometry(0.05, 0.05, 0.3, 10), bm); stick.rotation.z = Math.PI / 2; bone.add(stick);
    [[-0.16, 0.045], [-0.16, -0.045], [0.16, 0.045], [0.16, -0.045]].forEach(function (p) { bone.add(sp(bm, 0.065, 0.065, 0.065, p[0], p[1], 0)); }); props.bone = bone;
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
    square: drawTex(function (x) { x.fillStyle = '#fff'; x.fillRect(12, 20, 40, 24); }),
  };
  const parts = [];
  function spawn(tex, x, y, z, o) {
    o = o || {};
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, color: o.color || 0xffffff }));
    s.position.set(x, y, z); const size = o.size || 0.3; s.scale.setScalar(size); scene.add(s);
    parts.push({ s: s, vx: o.vx || 0, vy: o.vy === undefined ? 0.8 : o.vy, vz: o.vz || 0, g: o.g || 0, life: 0, max: o.life || 1.2, size: size, grow: o.grow || 0, wob: o.wob || 0, floor: o.floor });
  }
  function burst(tex, p, n, o) {
    o = o || {};
    for (let i = 0; i < n; i++) spawn(tex, p.x + (Math.random() - 0.5) * (o.spread || 0.6), p.y + (Math.random() - 0.5) * (o.spread || 0.6) * 0.7, p.z + (Math.random() - 0.5) * (o.spread || 0.6) + 0.2,
      { vx: (Math.random() - 0.5) * (o.v || 1.2), vy: (o.vy === undefined ? 1 : o.vy) + Math.random() * 0.8, vz: (Math.random() - 0.5) * 0.5, g: o.g || 0, life: (o.life || 1) + Math.random() * 0.4, size: (o.size || 0.28) * (0.7 + Math.random() * 0.6), color: o.colors ? pick(o.colors) : o.color, wob: o.wob });
  }
  function confetti() {
    for (let i = 0; i < 70; i++) spawn(TEX.square, (Math.random() - 0.5) * 6, 3.4 + Math.random() * 1.5, (Math.random() - 0.5) * 2 + 1, { vx: (Math.random() - 0.5) * 1.5, vy: -0.5 - Math.random(), g: 1.2, life: 2.6, size: 0.14 + Math.random() * 0.1, color: pick([0xff5c8d, 0xffc843, 0x4fbff5, 0x4fcf86, 0x8a6bf2]), wob: 4 });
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
  let dog = null, dogKey = '', mode = 'boot', seq = false, sleeping = false, tool = 'hand', toy = 'ball', salonTab = 'care', livingTab = 'tricks';
  let bath = { stage: 0, foam: 0, dry: 0 };
  const bubbles = [];
  const tmpV = new T.Vector3();

  function makeDog(breed, d) {
    if (dog) scene.remove(dog.root);
    dog = new Dog(breed); scene.add(dog.root); dogKey = breed;
    if (d) { applyLook(d); dog.autoIdle = true; }
    dog.onIdleBit = function (bit) { if (mode !== 'game') return; if (bit === 'bark') sfx.bark(pitch()); if (bit === 'yawn') tone(500, 0.5, 'sine', 0.05, 0, 250); };
    return dog;
  }
  function pitch() { const d = cur(); return d ? [1.5, 1.2, 1][stageOf(d.level)] : 1.3; }
  function applyLook(d) {
    const st = STAGES[stageOf(d.level)]; dog.setGrowth(st.scale, st.head);
    ['head', 'eyes', 'neck', 'back'].forEach(function (s) { dog.setAccessory(s, d.acc[s]); });
    dog.setDirt(clamp((70 - d.stats.clean) / 50, 0, 1)); dog.setMess(clamp((70 - d.brush) / 50, 0, 1)); dog.setFoam(0);
  }
  function mood() { const s = cur().stats; return (s.food + s.fun + s.clean + s.energy + s.love) / 500; }

  /* ============ rooms ============ */
  let bgFlip = false, bgNow = '';
  function setBg(name) {
    if (bgNow === name) return; bgNow = name;
    const a = bgFlip ? $('#bgA') : $('#bgB'), b = bgFlip ? $('#bgB') : $('#bgA'); bgFlip = !bgFlip;
    a.style.backgroundImage = 'url(bg/' + name + '.jpg)'; a.classList.add('on'); b.classList.remove('on');
  }
  function hint(key, vars, sticky) {
    const el = $('#hint'); el.textContent = tr(key, Object.assign({ n: cur() ? cur().name : '' }, vars || {})); el.classList.remove('off');
    clearTimeout(hint.t); if (!sticky) hint.t = setTimeout(function () { el.classList.add('off'); }, 4200);
  }
  function resetWorld() {
    clearTimers(); seq = false; sleeping = false; $('#night').style.opacity = 0;
    ['bowl', 'tub', 'bed', 'podium', 'ball', 'frisbee', 'bone'].forEach(function (k) { props[k].visible = false; });
    while (props.foodSlot.children.length) props.foodSlot.remove(props.foodSlot.children[0]);
    bubbles.forEach(function (b) { scene.remove(b.m); }); bubbles.length = 0;
    scene.add(props.ball); scene.add(props.frisbee); scene.add(props.bone);
    if (dog) { dog.move = null; dog.root.position.set(0, 0, 0); dog.setHold('idle'); dog.play('idle', 0); dog.face(0.45); dog.setFoam(0); dog.autoIdle = true; }
    bath = { stage: 0, foam: 0, dry: 0 };
  }
  function enterRoom(id, quiet) {
    resetWorld(); state.room = id; tool = 'hand';
    const d = cur(); let lights = 'def';
    if (id === 'living') { setBg('living'); hint('h_living'); }
    if (id === 'kitchen') { setBg('kitchen'); props.bowl.visible = true; dog.root.position.set(-0.35, 0, 0); hint('h_kitchen'); }
    if (id === 'bath') {
      setBg('bath'); props.tub.visible = true; const k = 0.45 + 0.5 * dog.growth; props.tub.scale.set(1.2 * k, k, k);
      dog.root.position.set(0, 0.12, 0); dog.setHold('sit'); dog.face(0.3); dog.autoIdle = false; tool = 'soap'; hint('h_bath0', null, true);
    }
    if (id === 'salon') { setBg('salon'); props.podium.visible = true; dog.root.position.set(0, 0.14, 0); dog.autoIdle = false; tool = salonTab === 'care' ? 'brush' : 'hand'; lights = 'salon'; hint('h_salon'); }
    if (id === 'park') { setBg(state.place); lights = 'park'; dog.root.position.set(0, 0, 0.4); hint(toy === 'ball' ? 'h_park' : 'h_parkF'); }
    if (id === 'bedroom') { setBg('bedroom'); lights = 'bedroom'; props.bed.visible = true; const k = 0.7 + 0.3 * dog.growth; props.bed.scale.setScalar(k); dog.root.position.set(0, 0.16 * k, 0); dog.setHold('lie'); dog.autoIdle = false; hint('h_bedroom'); }
    setLights(lights); applyLook(d); buildTray(); buildNav(); if (!quiet) sfx.pop(); save();
  }

  /* ============ stats, xp ============ */
  function add(stat, v) { const s = cur().stats; s[stat] = clamp(s[stat] + v, 0, 100); }
  function gainXp(v) {
    const d = cur(); d.xp += v;
    let up = false;
    while (d.xp >= xpNeed(d.level)) { d.xp -= xpNeed(d.level); d.level++; up = true; }
    if (up) after(0.6, function () { levelUp(d); });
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
  function banner(text) { const b = $('#banner'); b.textContent = text; b.classList.add('on'); clearTimeout(banner.t); banner.t = setTimeout(function () { b.classList.remove('on'); }, 1900); }
  function celebrate(xp) {
    const p = dog.point('head', tmpV); burst(TEX.star, p, 8, { size: 0.3, vy: 0.8 }); burst(TEX.heart, p, 4, { size: 0.3 }); sfx.win(); gainXp(xp);
  }

  /* ============ HUD ============ */
  function buildStats() {
    const box = $('#stats'); box.textContent = '';
    STATS.forEach(function (s) { box.append(h('div', { class: 'stat', id: 'st_' + s[0], title: tr('s_' + s[0]) }, h('span', { text: s[1] }), h('div', { class: 'bar' }, h('i', { style: 'background:' + s[2] })))); });
  }
  function refreshHud() {
    const d = cur(); if (!d) return;
    $('#playerFace').textContent = AVATARS[state.player.avatar] || AVATARS[0]; $('#playerLabel').textContent = state.player.name; $('#playerSub').textContent = tr('profile');
    $('#dogLabel').textContent = d.name; $('#dogSub').textContent = tr('lvl') + ' ' + d.level + ' · ' + tr('st_' + stageOf(d.level));
    $('#dogFace').style.background = '#' + BREEDS[d.breed].main.toString(16).padStart(6, '0');
    $('#xpBar').style.width = Math.round(d.xp / xpNeed(d.level) * 100) + '%';
    STATS.forEach(function (s) { const el = $('#st_' + s[0]); if (!el) return; const v = d.stats[s[0]]; el.querySelector('i').style.width = Math.round(v) + '%'; el.classList.toggle('low', v < 35); });
    document.querySelectorAll('#nav button').forEach(function (b) { const r = ROOMS.filter(function (x) { return x.id === b.dataset.room; })[0]; const dot = b.querySelector('.dot'); if (dot) dot.hidden = !(r.need && d.stats[r.need] < 35); });
  }
  function buildNav() {
    const nav = $('#nav'); nav.textContent = '';
    ROOMS.forEach(function (r) {
      const b = h('button', { 'data-room': r.id, class: state.room === r.id ? 'on' : '', on: { click: function () { initAudio(); if (state.room !== r.id) enterRoom(r.id); } } },
        h('span', { class: 'dot', hidden: '' }), h('span', { class: 'e', text: r.id === 'park' && state.place === 'beach' ? '🏖️' : r.icon }), h('span', { class: 'l', text: tr('r_' + r.id) }));
      nav.append(b);
    });
    refreshHud();
  }
  function item(emoji, label, onClick, opts) {
    opts = opts || {};
    const b = h('button', { class: 'item' + (opts.on ? ' on' : '') + (opts.lock ? ' locked' : ''), on: { click: function () { initAudio(); onClick(); } } }, h('span', { class: 'e', text: emoji }), h('span', { class: 'l', text: label }));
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
      if (livingTab === 'tricks') TRICKS.forEach(function (t) { const locked = d.level < t[2]; tray.append(item(t[1], tr('t_' + t[0]), function () { locked ? (hint('h_locked', { l: t[2] }), sfx.tap()) : doTrick(t); }, { lock: locked ? t[2] : 0 })); });
      else { tray.append(item('🦴', tr('toy_bone'), playBone)); tray.append(item('🫧', tr('toy_bubbles'), blowBubbles)); }
    }
    if (r === 'kitchen') FOODS.forEach(function (f) { tray.append(item(f[1], tr('f_' + f[0]), function () { feed(f); })); });
    if (r === 'bath') [['soap', '🧼'], ['shower', '🚿'], ['towel', '🧺']].forEach(function (t) { tray.append(item(t[1], tr('tool_' + t[0]), function () { tool = t[0]; sfx.tap(); buildTray(); }, { on: tool === t[0] })); });
    if (r === 'salon') {
      tabs(['care', 'head', 'eyes', 'neck', 'back'], salonTab, function (t) { salonTab = t; tool = t === 'care' ? 'brush' : 'hand'; buildTray(); });
      if (salonTab === 'care') tray.append(item('🪮', tr('tool_brush'), function () { tool = 'brush'; sfx.tap(); buildTray(); }, { on: tool === 'brush' }));
      else {
        tray.append(item('🚫', tr('none'), function () { wear(salonTab, null); }, { on: !d.acc[salonTab] }));
        Object.keys(ACCESSORIES[salonTab]).forEach(function (id) { tray.append(item(ACCESSORIES[salonTab][id].icon, '', function () { wear(salonTab, id); }, { on: d.acc[salonTab] === id })); });
      }
    }
    if (r === 'park') {
      tray.append(item('🎾', tr('tool_ball'), function () { toy = 'ball'; sfx.tap(); hint('h_park'); buildTray(); }, { on: toy === 'ball' }));
      tray.append(item('🥏', tr('tool_frisbee'), function () { toy = 'frisbee'; sfx.tap(); hint('h_parkF'); buildTray(); }, { on: toy === 'frisbee' }));
      tray.append(item(state.place === 'park' ? '🏖️' : '🌳', tr(state.place === 'park' ? 'go_beach' : 'go_park'), function () { state.place = state.place === 'park' ? 'beach' : 'park'; sfx.whoosh(); enterRoom('park', true); }));
    }
    if (r === 'bedroom') tray.append(item(sleeping ? '☀️' : '🌙', tr(sleeping ? 'wake' : 'sleep'), toggleSleep, { on: sleeping }));
  }

  /* ============ care actions ============ */
  function doTrick(t) {
    if (seq || dog.busy()) return;
    const d = cur(); sfx.tap(); dog.face(0.25);
    if (t[0] === 'bark') { sfx.bark(pitch()); after(0.45, function () { sfx.bark(pitch()); }); }
    if (t[0] === 'spin' || t[0] === 'flip') sfx.whoosh();
    if (t[0] === 'dance') { [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4].forEach(function (w, i) { after(w, function () { tone([523, 659, 784, 659][i % 4], 0.18, 'square', 0.06); spawn(TEX.note, (Math.random() - 0.5) * 1.6, 1.6, 0.3, { vy: 0.7, life: 1.2, size: 0.3, wob: 3 }); }); }); }
    dog.play(t[0], t[3], function () {
      add('fun', 7); add('love', 3); add('energy', -1.5); d.n.tricks++; celebrate(5); dog.face(0.45);
    });
  }
  function playBone() {
    if (seq || dog.busy()) return; seq = true;
    dog.mouthSlot.add(props.bone); props.bone.position.set(0, 0, 0.04); props.bone.rotation.set(0, 0, 0); props.bone.scale.setScalar(1 / (dog.growth * dog.headScale) * 0.9 * dog.growth + 0.2); props.bone.visible = true;
    sfx.squeak(); dog.play('shake', 1.1, function () {
      sfx.squeak(); dog.play('happy', 0.84, function () { sfx.squeak(); dog.play('bow', 1.0, function () { props.bone.visible = false; scene.add(props.bone); seq = false; add('fun', 12); add('energy', -2); celebrate(4); }); });
    });
  }
  function blowBubbles() {
    sfx.whoosh(); hint('h_bubbles');
    const bm = new T.MeshStandardMaterial({ color: 0xbfe9ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.4 });
    for (let i = 0; i < 9; i++) {
      const m = new T.Mesh(SPH, bm), k = 0.13 + Math.random() * 0.1; m.scale.setScalar(k);
      m.position.set((Math.random() - 0.5) * 4.2, 0.3 + Math.random() * 0.6, 0.6 + Math.random() * 1.2); scene.add(m);
      bubbles.push({ m: m, vy: 0.25 + Math.random() * 0.3, ph: Math.random() * 6, r: k });
    }
    if (!seq && !dog.busy()) dog.play('bark', 0.7); sfx.yip();
  }
  function popBubble(i) {
    const b = bubbles[i]; burst(TEX.bubble, b.m.position, 5, { size: 0.12, v: 1.6, vy: 0.2, life: 0.4, spread: 0.2 }); scene.remove(b.m); bubbles.splice(i, 1);
    sfx.pop(); add('fun', 3); gainXp(1); if (!seq && !dog.busy()) dog.play('happy', 0.42);
  }
  function feed(f) {
    if (seq || dog.busy()) return; seq = true;
    const d = cur(), full = d.stats.food > 96, drink = f[0] === 'water' || f[0] === 'milk';
    while (props.foodSlot.children.length) props.foodSlot.remove(props.foodSlot.children[0]);
    const model = buildFood(f[0]); props.foodSlot.add(model); model.scale.setScalar(0.01); sfx.pop();
    let k = 0; const growIn = function () { k += 0.12; model.scale.setScalar(Math.min(1, k) * 1.25); if (k < 1) after(0.016, growIn); }; growIn();
    const bp = props.bowl.position, reach = 0.98 * dog.growth * dog.headScale + 0.05, len = Math.hypot(bp.x + 0.35, bp.z);
    dog.moveTo(bp.x - (bp.x + 0.35) / len * reach, bp.z - bp.z / len * reach, 1.8, function () {
      dog.faceTo(bp.x, bp.z);
      for (let i = 0; i < 9; i++) after(0.25 + i * 0.24, function () {
        drink ? sfx.splash() : sfx.munch(); model.scale.multiplyScalar(0.84);
        burst(drink ? TEX.drop : TEX.dot, { x: bp.x, y: 0.4, z: bp.z }, 3, { size: 0.07, v: 1.4, vy: 1.2, g: 6, life: 0.5, spread: 0.2, color: drink ? 0xffffff : 0xc27a3e });
      });
      dog.play('eat', 2.5, function () {
        props.foodSlot.remove(model); add('food', f[2]); add('love', 2); add('clean', -1.5); add('energy', 2); d.n.meals++;
        if (full) hint('h_full');
        dog.play('happy', 0.84, function () { dog.moveTo(-0.35, 0, 1.8, function () { dog.face(0.45); seq = false; }); });
        celebrate(6); sfx.bark(pitch());
      });
    });
  }
  function wear(slot, id) {
    const d = cur(); d.acc[slot] = id; dog.setAccessory(slot, id); sfx.sparkle();
    burst(TEX.star, dog.point(slot === 'head' || slot === 'eyes' ? 'head' : 'body', tmpV), 7, { size: 0.26 });
    if (!dog.busy()) dog.play(id ? 'spin' : 'tilt', id ? 1.0 : 0.8);
    if (id) { add('fun', 3); add('love', 2); gainXp(2); } buildTray(); save();
  }
  function toggleSleep() {
    sleeping = !sleeping; sfx.tap();
    if (sleeping) { $('#night').style.opacity = 1; setLights('sleep'); dog.play('yawn', 1.4, null); dog.hold = 'sleep'; hint('h_sleep', null, true); }
    else { $('#night').style.opacity = 0; setLights('bedroom'); dog.hold = 'lie'; dog.play('yawn', 1.5, function () { sfx.bark(pitch()); }); hint('h_bedroom'); gainXp(3); }
    buildTray();
  }
  function throwToy(x, z) {
    if (seq || dog.busy()) return; seq = true;
    const d = cur(), isBall = toy === 'ball', obj = isBall ? props.ball : props.frisbee;
    x = clamp(x, -2.8, 2.8); z = clamp(z, -3.2, 0.6);
    scene.add(obj); obj.visible = true; obj.scale.setScalar(isBall ? 0.16 : 1); if (!isBall) obj.scale.setScalar(1);
    const from = new T.Vector3(0.6, 1.0, camDist - 1.6), to = new T.Vector3(x, isBall ? 0.16 : 0.95, z), dur = isBall ? 0.85 : 1.25;
    obj.userData.fly = { t: 0, dur: dur, from: from, to: to, arc: isBall ? 1.6 : 0.7, bounce: isBall };
    sfx.whoosh(); d.n.fetches++;
    let arrived = false, landed = false;
    const grab = function () {
      if (!arrived || !landed) return;
      const pickUp = function () {
        obj.userData.fly = null; dog.mouthSlot.add(obj); obj.position.set(0, isBall ? -0.02 : 0, isBall ? 0.1 : 0.12); obj.rotation.set(0, 0, 0);
        const inv = 1 / (dog.growth * dog.headScale); obj.scale.setScalar((isBall ? 0.15 : 0.85) * inv * (0.6 + 0.4 * dog.growth)); sfx.yip();
      };
      const bringBack = function () {
        dog.moveTo(0, 0.5, 4.2, function () {
          scene.add(obj); obj.position.set(0.5, isBall ? 0.16 : 0.03, 1.3); obj.scale.setScalar(isBall ? 0.16 : 1); obj.rotation.set(0, 0, 0); dog.face(0.3);
          add('fun', 13); add('energy', -4); add('clean', -2.5); add('love', 2); celebrate(7); sfx.bark(pitch());
          dog.play('happy', 0.84, function () { seq = false; obj.visible = false; if (cur().stats.energy < 30) hint('h_tired'); });
        });
      };
      if (isBall) { pickUp(); bringBack(); }
      else { after(0.3, pickUp); dog.play('jumpCatch', 0.7, bringBack); }
    };
    const off = isBall ? 0.75 * dog.growth : 0.6 * dog.growth, len = Math.hypot(x, z - 0.4) || 1;
    dog.moveTo(x - x / len * off, z - (z - 0.4) / len * off, 4.6, function () { arrived = true; dog.faceTo(x, z); grab(); });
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
      if (bath.foam >= 1 && bath.stage === 0) { bath.stage = 1; tool = 'shower'; sfx.sparkle(); hint('h_bath1', null, true); buildTray(); }
    } else if (tool === 'shower') {
      if (bath.stage === 0 && bath.foam < 0.2) { hint('h_soapFirst'); return; }
      bath.foam = Math.max(0, bath.foam - 0.055); dog.setFoam(bath.foam); sfx.splash(); dog.setDirt(0);
      for (let i = 0; i < 3; i++) spawn(TEX.drop, pt.x + (Math.random() - 0.5) * 0.7, pt.y + 1.1 + Math.random() * 0.4, pt.z + 0.2, { vy: -2.5, g: 5, life: 0.6, size: 0.1 });
      d.stats.clean = Math.max(d.stats.clean, Math.min(88, d.stats.clean + 2));
      if (bath.foam <= 0 && bath.stage <= 1) { bath.stage = 2; tool = 'towel'; sfx.sparkle(); hint('h_bath2', null, true); buildTray(); dog.play('shake', 0.9); burst(TEX.drop, dog.point('body', tmpV), 14, { size: 0.09, v: 3.5, vy: 1.5, g: 6, life: 0.6 }); }
    } else if (tool === 'towel') {
      if (bath.foam > 0.05) { hint('h_rinse'); return; }
      if (bath.stage < 2) { hint('h_soapFirst'); return; }
      bath.dry += 0.07; dog.petting = 0.5; sfx.scrub();
      if (Math.random() < 0.5) spawn(TEX.star, pt.x, pt.y, pt.z + 0.3, { vy: 0.5, life: 0.8, size: 0.2 });
      if (bath.dry >= 1) { bath = { stage: 0, foam: 0, dry: 0 }; d.stats.clean = 100; add('love', 6); d.n.baths++; tool = 'soap'; hint('h_bathDone'); buildTray(); dog.play('shake', 0.8, function () { dog.play('bark', 0.7); sfx.bark(pitch()); }); celebrate(15); }
    } else if (tool === 'brush') {
      const was = d.brush; d.brush = Math.min(100, d.brush + 3); dog.setMess(clamp((70 - d.brush) / 50, 0, 1)); dog.petting = 0.6; sfx.scrub(); add('love', 0.5);
      if (Math.random() < 0.5) spawn(TEX.star, pt.x + (Math.random() - 0.5) * 0.3, pt.y, pt.z + 0.3, { vy: 0.6, life: 0.9, size: 0.2 });
      if (d.brush >= 100 && was < 100) { hint('h_brushDone'); add('clean', 5); dog.play('spin', 1.0); celebrate(10); }
    }
  }
  function tapDog() {
    if (sleeping || seq || dog.busy()) return;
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
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    ptr = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), dist: 0, acc: 0, onDog: !!hitDog(e) };
    const c = $('#cursor'); c.textContent = TOOL_ICON[tool] || '✋'; c.style.display = 'block'; moveCursor(e);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (dog) { const r = canvas.getBoundingClientRect(); dog.lookX = clamp(((e.clientX - r.left) / r.width * 2 - 1) * 1.2, -1, 1); dog.lookY = clamp(-((e.clientY - r.top) / r.height * 2 - 1) - 0.1, -1, 1); }
    if (!ptr || mode !== 'game') return;
    const dd = Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y); ptr.x = e.clientX; ptr.y = e.clientY; ptr.dist += dd; moveCursor(e);
    const pt = hitDog(e);
    if (pt && !seq) { ptr.acc += dd; if (ptr.acc > 24) { ptr.acc = 0; rub(pt); } }
  });
  function endPtr(e) {
    if (!ptr) return; $('#cursor').style.display = 'none';
    const quick = ptr.dist < 14 && performance.now() - ptr.t < 450, p = ptr; ptr = null;
    if (mode !== 'game' || !quick || e.type === 'pointercancel') return;
    /* bubbles first */
    for (let i = 0; i < bubbles.length; i++) {
      tmpV.copy(bubbles[i].m.position).project(camera); const r = canvas.getBoundingClientRect();
      if (Math.hypot((tmpV.x + 1) / 2 * r.width + r.left - e.clientX, (1 - tmpV.y) / 2 * r.height + r.top - e.clientY) < 56) { popBubble(i); return; }
    }
    if (p.onDog) { if (tool === 'hand' || state.room !== 'bath') tapDog(); else { const pt = hitDog(e); if (pt) rub(pt); } return; }
    if (state.room === 'park') { setRay(e); const g = new T.Vector3(); if (ray.ray.intersectPlane(plane, g)) throwToy(g.x, g.z); }
  }
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);

  /* ============ thought bubble ============ */
  let thinkT = 6, thinkRoom = null;
  const NEED_ICON = { food: '🍖', fun: '🎾', clean: '🛁', energy: '💤', love: '💖' }, NEED_ROOM = { food: 'kitchen', fun: 'park', clean: 'bath', energy: 'bedroom', love: 'living' };
  function updateThink(dt) {
    const el = $('#think');
    if (mode !== 'game' || sleeping || seq) { el.hidden = true; return; }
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
    $('#adoptBtn').textContent = tr('adopt'); $('#adoptBack').textContent = tr('back');
    if (mode === 'adopt') showBreed(0);
    if (mode === 'game') { buildStats(); buildNav(); buildTray(); $('#hint').classList.add('off'); }
  }
  function toggleLang() { initAudio(); sfx.tap(); state.lang = state.lang === 'es' ? 'en' : 'es'; applyLang(); save(); }

  function goTitle() {
    mode = 'title'; camLook = 1.0; show('title'); setBg('park'); setLights('park'); resetWorld();
    const d = cur(); makeDog(d ? d.breed : 'golden', d || null); dog.mood = 1; dog.autoIdle = true; dog.root.position.set(0, 0, 0);
    if (!d) dog.setGrowth(0.72, 1.14);
  }
  let pickedAvatar = 0;
  function goSetup() {
    mode = 'setup'; show('setup');
    const box = $('#avatars'); box.textContent = '';
    AVATARS.forEach(function (a, i) { box.append(h('button', { type: 'button', class: i === pickedAvatar ? 'on' : '', text: a, on: { click: function () { pickedAvatar = i; sfx.tap(); box.querySelectorAll('button').forEach(function (b, j) { b.classList.toggle('on', j === i); }); } } })); });
  }
  let breedIdx = 0;
  function goAdopt() {
    mode = 'adopt'; camLook = 0.05; show('adopt'); setBg('shelter'); setLights('def'); resetWorld(); $('#adoptBack').hidden = !state.dogs.length; $('#dogName').value = '';
    const dots = $('#breedDots'); dots.textContent = ''; BREED_KEYS.forEach(function () { dots.append(h('i')); });
    showBreed(0);
  }
  function showBreed(step) {
    breedIdx = (breedIdx + step + BREED_KEYS.length) % BREED_KEYS.length; const k = BREED_KEYS[breedIdx];
    if (dogKey !== k || step) { makeDog(k, null); dog.setGrowth(0.72, 1.14); dog.mood = 1; dog.autoIdle = true; dog.setAccessory('neck', 'red'); dog.root.position.set(0, 0, 0.3); dog.play('spin', 0.8); if (step) { sfx.pop(); after(0.3, function () { sfx.bark(1.5); }); } }
    $('#breedName').textContent = tr('b_' + k); $('#breedDesc').textContent = tr('d_' + k);
    document.querySelectorAll('#breedDots i').forEach(function (d, i) { d.classList.toggle('on', i === breedIdx); });
  }
  function startGame(first) {
    mode = 'game'; camLook = 0.85; show('hud'); const d = cur(); makeDog(d.breed, d); buildStats(); enterRoom(first ? 'living' : (state.room || 'living'), true);
  }

  /* modal */
  function openModal() { const s = $('#sheet'); s.textContent = ''; $('#modal').hidden = false; return s; }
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
      const face = h('span', { class: 'face', text: '🐾', style: 'background:#' + BREEDS[d.breed].main.toString(16).padStart(6, '0') });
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

  /* wiring */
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
    e.preventDefault(); initAudio(); const n = $('#dogName').value.trim().slice(0, 12) || pick(tr('names')); $('#dogName').blur();
    const d = newDog(BREED_KEYS[breedIdx], n); state.dogs.push(d); state.cur = state.dogs.length - 1; save(); startGame(true); certificate(d);
  });
  $('#playerChip').addEventListener('click', function () { initAudio(); sfx.tap(); profile(); });
  $('#dogChip').addEventListener('click', function () { initAudio(); sfx.tap(); kennel(); });
  $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal' && !$('#sheet .cert')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });

  /* ============ loop ============ */
  let last = performance.now(), tick = 0, zz = 0;
  function frame(tm) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (tm - last) / 1000); last = tm; now += dt;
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
    if (mode === 'game' && cur()) {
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
    updateParts(dt);
    if (Math.abs(camLook - camLookNow) > 0.001) { camLookNow += (camLook - camLookNow) * Math.min(1, dt * 5); camera.lookAt(0, camLookNow, 0); }
    renderer.render(scene, camera);
  }

  /* ============ boot ============ */
  function start(hot) {
    load(hot); resize(); applyLang(); setSound(state.sound); goTitle();
    requestAnimationFrame(frame);
    const img = new Image(); img.onload = img.onerror = function () { const l = $('#loading'); l.style.opacity = 0; setTimeout(function () { l.remove(); }, 500); }; img.src = 'bg/park.jpg';
    ['living', 'kitchen', 'bath', 'salon', 'bedroom', 'shelter', 'beach'].forEach(function (n) { const i = new Image(); i.src = 'bg/' + n + '.jpg'; });
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () { return state; });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
