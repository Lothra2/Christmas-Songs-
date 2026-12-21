/* Estado autoritativo de la partida. Solo lo ejecuta el anfitrión.
   Los jugadores mandan "disparo acertado" (la IA corre en su celular, así se siente instantáneo)
   y el anfitrión valida, aplica daño, cuenta bajas y decide quién gana.

   Modos:
   ffa      Todos contra todos
   teams    Por equipos (A contra B)
   infect   Infección: uno empieza zombi, a quien mata lo convierte
   last     Último en pie: 3 vidas, sin más
   ctf      Captura la bandera con estaciones QR
   zombies  Cooperativo contra oleadas de zombis en realidad aumentada */
import { COLORS, weaponById } from './weapons.js';

export const MAX_PLAYERS = 6;
export const MODES = {
  ffa:     { name: 'TODOS CONTRA TODOS', min: 2 },
  teams:   { name: 'POR EQUIPOS',        min: 2 },
  infect:  { name: 'INFECCIÓN',          min: 2 },
  last:    { name: 'ÚLTIMO EN PIE',      min: 2 },
  ctf:     { name: 'CAPTURA LA BANDERA', min: 2 },
  zombies: { name: 'ZOMBIS COOPERATIVO', min: 1 },
};
const RESPAWN_MS = 4000, COUNTDOWN_MS = 3300, LIVES = 3, CAPS = 3;
const MED_CD = 30000, AMMO_CD = 15000;

/* Tipos de zombi: vida, velocidad (m/s), daño, segundos entre golpes */
export const ZTYPES = {
  walker: { hp: 70,  v: .55, dmg: 12, rate: 1.3 },
  runner: { hp: 45,  v: 1.25, dmg: 8, rate: .9 },
  brute:  { hp: 260, v: .38, dmg: 26, rate: 1.8 },
};
const rnd = (a, b) => a + Math.random() * (b - a);

export class HostState {
  constructor({ bcast, sendTo }) {
    this.bcast = bcast; this.sendTo = sendTo;
    this.players = new Map(); this.phase = 'lobby';
    this.settings = { mode: 'ffa', kills: 10, time: 300, base: false };
    this.endAt = 0; this.liveAt = 0; this.lastSnap = 0; this.code = ''; this.lastTick = Date.now();
    this.resetMatch();
  }
  resetMatch() {
    this.teamScore = { A: 0, B: 0 }; this.flags = { A: null, B: null };
    this.zs = []; this.zid = 1; this.wave = 0; this.wstate = 'break'; this.wEnd = 0; this.toSpawn = 0; this.spawnT = 0; this.teamLives = 2; this.zkills = 0;
  }
  get mode() { return this.settings.mode; }

  freeColor(want) {
    const used = new Set([...this.players.values()].map(p => p.color));
    if (want && !used.has(want)) return want;
    const c = COLORS.find(c => !used.has(c.id)); return c ? c.id : COLORS[0].id;
  }
  addPlayer(id, name, color) {
    if (this.players.size >= MAX_PLAYERS && !this.players.has(id)) return false;
    this.players.set(id, { id, name: (String(name || '').replace(/[<>&"'`]/g, '').trim() || 'JUGADOR').slice(0, 12).toUpperCase(), color: this.freeColor(color), team: 'A', hp: 100, max: 100, kills: 0, deaths: 0, alive: true, respawnAt: 0, immuneUntil: 0, lastShot: 0, lives: LIVES, zombie: false, flag: null, medAt: -1e9, ammoAt: -1e9, needBase: false, nadeAt: 0, out: false });
    return true;
  }
  removePlayer(id) {
    const p = this.players.get(id);
    if (p && p.flag) this.flags[p.flag] = null;
    this.players.delete(id);
    if (this.phase === 'live') {
      const ps = [...this.players.values()], m = this.mode;
      if (m === 'zombies') { if (!ps.length) this.end('abandono'); }
      else if (ps.length < 2) this.end('abandono');
      else if (m === 'last' && ps.filter(q => !q.out).length <= 1) this.end('ultimo');
      else if ((m === 'teams' || m === 'ctf') && !(ps.some(q => q.team === 'A') && ps.some(q => q.team === 'B'))) this.end('abandono');
      else if (m === 'infect' && !ps.some(q => q.zombie)) { const z = ps[Math.random() * ps.length | 0]; this.infect(z); this.bcast({ t: 'feed', k: z.id, v: z.id, ev: 'newz' }); }
      else if (m === 'infect' && ps.every(q => q.zombie)) this.end('infectados');
    }
  }

  snapshot() {
    const now = Date.now();
    const rem = this.phase === 'live' ? Math.max(0, Math.ceil((this.endAt - now) / 1000)) : this.settings.time;
    const s = {
      t: 'snap', phase: this.phase, rem, settings: this.settings, code: this.code, teamScore: this.teamScore,
      flags: { A: this.flags.A, B: this.flags.B },
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, color: p.color, team: p.team, hp: Math.round(p.hp), max: p.max, kills: p.kills, deaths: p.deaths, alive: p.alive, lives: p.lives, zombie: p.zombie, flag: p.flag, needBase: p.needBase && !p.alive, out: p.out })),
    };
    if (this.mode === 'zombies') {
      s.zw = { wave: this.wave, state: this.wstate, left: this.toSpawn + this.zs.length, lives: this.teamLives, brk: Math.max(0, Math.ceil((this.wEnd - now) / 1000)), kills: this.zkills };
      s.zs = this.zs.map(z => [z.id, z.ty, z.tg, Math.round(z.b), +z.d.toFixed(2), Math.max(0, Math.round(z.hp)), z.mx, z.stun > now ? 1 : 0, z.d <= 1.05 ? 1 : 0]);
    }
    return s;
  }
  push() { this.lastSnap = Date.now(); this.bcast(this.snapshot()); }

  start(settings) {
    if (this.phase === 'countdown' || this.phase === 'live') return false;
    if (settings) this.settings = { mode: MODES[settings.mode] ? settings.mode : 'ffa', kills: +settings.kills || 10, time: +settings.time || 300, base: !!settings.base };
    if (this.players.size < MODES[this.mode].min) return false;
    this.resetMatch();
    const list = [...this.players.values()];
    list.forEach((p, i) => {
      Object.assign(p, { hp: 100, max: 100, kills: 0, deaths: 0, alive: true, respawnAt: 0, immuneUntil: 0, lives: LIVES, zombie: false, flag: null, needBase: false, medAt: -1e9, ammoAt: -1e9, out: false });
      p.team = (this.mode === 'teams' || this.mode === 'ctf') ? (i % 2 ? 'B' : 'A') : this.mode === 'zombies' ? 'A' : p.id;
    });
    if (this.mode === 'infect') { const z = list[Math.random() * list.length | 0]; this.infect(z); }
    this.phase = 'countdown'; this.liveAt = Date.now() + COUNTDOWN_MS;
    this.bcast({ t: 'start', settings: this.settings });
    this.push(); return true;
  }
  infect(p) { p.zombie = true; p.team = 'Z'; p.max = 150; p.hp = 150; }

  friendly(a, v) {
    switch (this.mode) {
      case 'teams': case 'ctf': return a.team === v.team;
      case 'infect': return a.zombie === v.zombie;
      case 'zombies': return true;
      default: return false;
    }
  }
  clampDmg(a, c) {
    const w = weaponById(c.w); if (!w) return 0;
    const now = Date.now();
    if (now - a.lastShot < Math.min(60, w.rate * 1000 * 0.5)) return 0;      // anti-spam
    a.lastShot = now;
    const max = w.dmg * (c.head ? w.head : 1) * 1.02;
    return Math.max(1, Math.min(Math.round(+c.dmg || 0), Math.round(max)));
  }

  /* ---------- Disparo entre jugadores ---------- */
  handleShot(from, c) {
    if (this.phase !== 'live') return;
    const a = this.players.get(from), v = this.players.get(c.tid), w = weaponById(c.w);
    if (!a || !v || !w || a === v || !a.alive || !v.alive || this.friendly(a, v)) return;
    const dmg = this.clampDmg(a, c); if (!dmg) return;
    const now = Date.now();
    v.hp = Math.max(0, v.hp - dmg);
    let freeze = 0;
    if (w.freeze && now > v.immuneUntil) { freeze = w.freeze; v.immuneUntil = now + freeze + 2500; }
    this.sendTo(v.id, { t: 'hurt', from: a.id, dmg, head: !!c.head, freeze, w: w.id });
    if (v.hp <= 0) this.kill(a, v, w.id, !!c.head);
    this.push();
  }

  kill(a, v, wid, head) {
    const now = Date.now();
    v.alive = false; v.deaths++; v.respawnAt = now + RESPAWN_MS; a.kills++;
    v.needBase = !!this.settings.base && this.mode !== 'last';
    let extra = null;
    if (v.flag) { this.flags[v.flag] = null; extra = 'flagdrop'; v.flag = null; }
    if (this.mode === 'infect' && a.zombie && !v.zombie) { this.infect(v); extra = 'infect'; }
    if (this.mode === 'teams') this.teamScore[a.team] = (this.teamScore[a.team] || 0) + 1;
    if (this.mode === 'last') { v.lives--; if (v.lives <= 0) { v.out = true; v.respawnAt = Infinity; extra = 'out'; } }
    this.bcast({ t: 'feed', k: a.id, v: v.id, w: wid, head, extra });
    // ¿terminó?
    const ps = [...this.players.values()];
    if (this.mode === 'ffa' && a.kills >= this.settings.kills) return this.end('bajas');
    if (this.mode === 'teams' && this.teamScore[a.team] >= this.settings.kills) return this.end('bajas');
    if (this.mode === 'infect' && ps.every(p => p.zombie)) return this.end('infectados');
    if (this.mode === 'last' && ps.filter(p => !p.out).length <= 1) return this.end('ultimo');
  }

  /* ---------- Estaciones QR ---------- */
  handleStation(from, code) {
    const p = this.players.get(from); if (!p || this.phase !== 'live') return;
    const now = Date.now(), reply = (ok, msg, extra) => this.sendTo(from, { t: 'st', code, ok, msg, ...extra });
    const [kind, team] = String(code).split('-');
    if (kind === 'MED') {
      if (!p.alive) return reply(false, 'ESTÁS FUERA');
      if (now - p.medAt < MED_CD) return reply(false, 'BOTIQUÍN EN ' + Math.ceil((MED_CD - (now - p.medAt)) / 1000) + ' s');
      p.medAt = now; p.hp = p.max; this.push(); return reply(true, 'VIDA AL MÁXIMO');
    }
    if (kind === 'AMMO') {
      if (!p.alive) return reply(false, 'ESTÁS FUERA');
      if (now - p.ammoAt < AMMO_CD) return reply(false, 'MUNICIÓN EN ' + Math.ceil((AMMO_CD - (now - p.ammoAt)) / 1000) + ' s');
      p.ammoAt = now; return reply(true, 'MUNICIÓN Y GRANADAS LLENAS', { refill: true });
    }
    if (kind === 'BASE') {
      if (p.alive) return reply(false, 'ESTA ES UNA BASE');
      if (team && (this.mode === 'teams' || this.mode === 'ctf') && team !== p.team) return reply(false, 'ESA NO ES TU BASE');
      if (!p.needBase) return reply(false, 'ESPERA A REAPARECER');
      if (now < p.respawnAt) return reply(false, 'ESPERA ' + Math.ceil((p.respawnAt - now) / 1000) + ' s');
      this.revive(p, p.max); this.push(); return reply(true, 'DE VUELTA AL COMBATE');
    }
    if (kind === 'FLAG' && this.mode === 'ctf' && (team === 'A' || team === 'B')) {
      if (!p.alive) return reply(false, 'ESTÁS FUERA');
      if (team !== p.team) {
        if (this.flags[team]) return reply(false, 'ESA BANDERA YA LA TIENEN');
        if (p.flag) return reply(false, 'YA LLEVAS UNA BANDERA');
        this.flags[team] = p.id; p.flag = team;
        this.bcast({ t: 'feed', k: p.id, v: null, ev: 'flag' }); this.push(); return reply(true, '¡BANDERA ROBADA! CORRE A TU BASE');
      }
      if (!p.flag) return reply(false, 'TU BANDERA ESTÁ A SALVO');
      if (this.flags[p.team]) return reply(false, 'RECUPERA TU BANDERA PRIMERO');
      this.flags[p.flag] = null; p.flag = null; this.teamScore[p.team]++; p.kills++;
      this.bcast({ t: 'feed', k: p.id, v: null, ev: 'cap' });
      if (this.teamScore[p.team] >= CAPS) { this.push(); this.end('capturas'); return reply(true, '¡CAPTURA!'); }
      this.push(); return reply(true, '¡CAPTURA! ' + this.teamScore[p.team] + '/' + CAPS);
    }
    return reply(false, 'ESTE CÓDIGO NO SIRVE EN ESTE MODO');
  }
  revive(p, hp) { p.alive = true; p.hp = hp; p.needBase = false; p.respawnAt = 0; }

  /* ---------- Granadas aturdidoras ---------- */
  handleNade(from, m) {
    const a = this.players.get(from); if (!a || !a.alive || this.phase !== 'live') return;
    const now = Date.now(); if (now - a.nadeAt < 3000) return; a.nadeAt = now;
    if (this.mode === 'zombies') {
      for (const id of (m.zids || []).slice(0, 12)) {
        const z = this.zs.find(z => z.id === id); if (!z) continue;
        z.stun = now + 3500; z.hp -= 20; z.d += .6;
        if (z.hp <= 0) this.zDie(z, a, false);
      }
      this.push(); return;
    }
    for (const id of (m.tids || []).slice(0, 6)) {
      const v = this.players.get(id); if (!v || !v.alive || v === a || this.friendly(a, v)) continue;
      this.sendTo(id, { t: 'incoming', from: a.id, fuse: Math.min(2000, +m.fuse || 1500) });
    }
  }

  /* ---------- Cooperativo: revivir ---------- */
  handleRevive(from, tid) {
    const a = this.players.get(from), v = this.players.get(tid);
    if (!a || !v || a === v || !a.alive || v.alive || this.phase !== 'live' || this.mode !== 'zombies') return;
    this.revive(v, 50); this.bcast({ t: 'feed', k: a.id, v: v.id, ev: 'revive' }); this.push();
  }

  /* ---------- Kill cam: reenvío de la foto a la víctima ---------- */
  handleKcam(from, m) {
    if (typeof m.img !== 'string' || !m.img.startsWith('data:image/jpeg;base64,') || m.img.length > 150000 || !this.players.has(m.to) || m.to === from) return;
    this.sendTo(m.to, { t: 'kcam', from, img: m.img, w: m.w, head: !!m.head });
  }

  /* ---------- Zombis ---------- */
  handleZhit(from, c) {
    if (this.phase !== 'live' || this.mode !== 'zombies') return;
    const a = this.players.get(from), z = this.zs.find(z => z.id === c.zid);
    if (!a || !a.alive || !z) return;
    const dmg = this.clampDmg(a, c); if (!dmg) return;
    z.hp -= dmg; z.d += Math.min(.5, dmg / 140);
    if (z.hp <= 0) this.zDie(z, a, !!c.head);
  }
  zDie(z, a, head) {
    this.zs = this.zs.filter(x => x !== z); this.zkills++; if (a) a.kills++;
    this.bcast({ t: 'zdie', id: z.id, by: a ? a.id : null, head, ty: z.ty });
  }
  alivePlayers() { return [...this.players.values()].filter(p => p.alive); }
  pickTarget() {
    const al = this.alivePlayers(); if (!al.length) return null;
    const cnt = id => this.zs.filter(z => z.tg === id).length;
    return al.sort((x, y) => cnt(x.id) - cnt(y.id))[0];
  }
  spawnZombie(now) {
    const tg = this.pickTarget(); if (!tg) return;
    const w = this.wave, r = Math.random();
    const ty = w >= 3 && r < .12 + w * .02 ? 'brute' : w >= 2 && r < .45 ? 'runner' : 'walker';
    const T = ZTYPES[ty], hp = Math.round(T.hp * (1 + .12 * (w - 1)));
    this.zs.push({ id: this.zid++, ty, tg: tg.id, b: rnd(-65, 65), d: rnd(7, 11), v: T.v * rnd(.9, 1.15) * (1 + .04 * (w - 1)), hp, mx: hp, atk: rnd(.3, .8), stun: 0 });
  }
  zTick(now, dt) {
    if (this.wstate === 'break') {
      if (now >= this.wEnd) {
        this.wave++; this.wstate = 'fight';
        const n = this.players.size; this.toSpawn = Math.round((5 + this.wave * 3) * Math.pow(n, .8)); this.spawnT = 0;
        this.bcast({ t: 'wave', wave: this.wave });
      }
      return;
    }
    const perPlayer = 3 + Math.floor(this.wave / 2), al = this.alivePlayers();
    this.spawnT -= dt;
    if (this.toSpawn > 0 && this.spawnT <= 0 && al.length && this.zs.length < perPlayer * al.length) {
      this.spawnZombie(now); this.toSpawn--; this.spawnT = Math.max(.7, 2.4 - this.wave * .15);
    }
    for (const z of this.zs) {
      let p = this.players.get(z.tg);
      if (!p || !p.alive) { const n = this.pickTarget(); if (!n) continue; z.tg = n.id; z.b = rnd(-65, 65); z.d = Math.max(z.d, rnd(5, 8)); p = n; }
      if (z.stun > now) continue;
      if (z.d > 1) { z.d = Math.max(1, z.d - z.v * dt); continue; }
      z.atk -= dt;
      if (z.atk <= 0) {
        const T = ZTYPES[z.ty]; z.atk = T.rate;
        const dmg = Math.round(T.dmg * (1 + .05 * (this.wave - 1)));
        p.hp = Math.max(0, p.hp - dmg);
        this.sendTo(p.id, { t: 'hurt', from: 'z' + z.id, dmg, claw: true, w: 'claw' });
        if (p.hp <= 0) this.down(p, now);
      }
    }
    if (this.toSpawn <= 0 && !this.zs.length) { this.wstate = 'break'; this.wEnd = now + 7000; this.teamLives = Math.min(3, this.teamLives + (this.wave % 3 === 0 ? 1 : 0)); this.bcast({ t: 'wave', clear: this.wave }); }
  }
  down(p, now) {
    p.alive = false; p.deaths++; p.respawnAt = Infinity;
    this.bcast({ t: 'feed', k: null, v: p.id, ev: 'down' });
    if (!this.alivePlayers().length) {
      if (this.teamLives > 0) {
        this.teamLives--;
        for (const q of this.players.values()) { q.respawnAt = now + 5000; }
        this.zs.forEach(z => { z.d = Math.max(z.d, rnd(6, 9)); z.stun = now + 5000; });
      } else this.end('caidos');
    }
  }

  end(why) {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    const ps = [...this.players.values()], m = this.mode;
    let list = ps.slice().sort((x, y) => y.kills - x.kills || x.deaths - y.deaths), winner = null, winTeam = null;
    if (m === 'ffa' || m === 'last') {
      if (m === 'last') list = ps.slice().sort((x, y) => (y.lives - x.lives) || (y.kills - x.kills));
      const top = list[0], sec = list[1];
      const tie = sec && (m === 'last' ? sec.lives === top.lives && sec.kills === top.kills : sec.kills === top.kills && sec.deaths === top.deaths);
      winner = tie ? null : top && top.id;
    } else if (m === 'teams' || m === 'ctf') {
      winTeam = this.teamScore.A === this.teamScore.B ? null : this.teamScore.A > this.teamScore.B ? 'A' : 'B';
    } else if (m === 'infect') {
      winTeam = ps.some(p => !p.zombie) ? 'H' : 'Z';
    } else if (m === 'zombies') winTeam = 'A';
    this.bcast({
      t: 'end', why, mode: m, winner, winTeam, teamScore: this.teamScore, wave: this.wave, zkills: this.zkills,
      players: list.map(p => ({ id: p.id, name: p.name, color: p.color, team: p.team, kills: p.kills, deaths: p.deaths, lives: p.lives, zombie: p.zombie })),
    });
  }

  backToLobby() { this.phase = 'lobby'; this.push(); }

  tick() {
    const now = Date.now(), dt = Math.min(.5, (now - this.lastTick) / 1000); this.lastTick = now;
    if (this.phase === 'countdown' && now >= this.liveAt) {
      this.phase = 'live'; this.endAt = now + this.settings.time * 1000;
      if (this.mode === 'zombies') { this.endAt = Infinity; this.wstate = 'break'; this.wEnd = now + 2500; }
      this.push();
    }
    if (this.phase !== 'live') return;
    let ch = false;
    for (const p of this.players.values()) {
      if (!p.alive && !p.out && now >= p.respawnAt && !p.needBase) { this.revive(p, this.mode === 'zombies' ? 60 : p.max); ch = true; }
    }
    if (this.mode === 'zombies') { this.zTick(now, dt); if (this.phase !== 'live') return; }
    if (now >= this.endAt) { this.end('tiempo'); return; }
    const rate = this.mode === 'zombies' ? 200 : 500;
    if (ch || now - this.lastSnap > rate) this.push();
  }
}
