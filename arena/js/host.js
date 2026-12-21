/* Estado autoritativo de la partida. Solo lo ejecuta el anfitrión.
   Los jugadores mandan "disparo acertado" (la IA corre en su celular, así se siente instantáneo)
   y el anfitrión valida, aplica daño, cuenta bajas y decide quién gana. */
import { COLORS, weaponById } from './weapons.js';

export const MAX_PLAYERS = 6;
const RESPAWN_MS = 4000, COUNTDOWN_MS = 3300;

export class HostState {
  constructor({ bcast, sendTo }) {
    this.bcast = bcast; this.sendTo = sendTo;
    this.players = new Map(); this.phase = 'lobby';
    this.settings = { kills: 10, time: 300 };
    this.endAt = 0; this.liveAt = 0; this.lastSnap = 0; this.code = '';
  }

  freeColor(want) {
    const used = new Set([...this.players.values()].map(p => p.color));
    if (want && !used.has(want)) return want;
    const c = COLORS.find(c => !used.has(c.id)); return c ? c.id : COLORS[0].id;
  }
  addPlayer(id, name, color) {
    if (this.players.size >= MAX_PLAYERS && !this.players.has(id)) return false;
    this.players.set(id, { id, name: (name || 'JUGADOR').slice(0, 12).toUpperCase(), color: this.freeColor(color), hp: 100, kills: 0, deaths: 0, alive: true, respawnAt: 0, immuneUntil: 0, lastShot: 0 });
    return true;
  }
  removePlayer(id) {
    this.players.delete(id);
    if (this.phase === 'live' && this.players.size < 2) this.end('abandono');
  }

  snapshot() {
    const rem = this.phase === 'live' ? Math.max(0, Math.ceil((this.endAt - Date.now()) / 1000)) : this.settings.time;
    return {
      t: 'snap', phase: this.phase, rem, settings: this.settings, code: this.code,
      players: [...this.players.values()].map(p => ({ id: p.id, name: p.name, color: p.color, hp: p.hp, kills: p.kills, deaths: p.deaths, alive: p.alive })),
    };
  }
  push() { this.lastSnap = Date.now(); this.bcast(this.snapshot()); }

  start(settings) {
    if (this.players.size < 2 || this.phase === 'countdown' || this.phase === 'live') return false;
    if (settings) this.settings = { kills: +settings.kills || 10, time: +settings.time || 300 };
    for (const p of this.players.values()) { p.hp = 100; p.kills = 0; p.deaths = 0; p.alive = true; p.respawnAt = 0; p.immuneUntil = 0; }
    this.phase = 'countdown'; this.liveAt = Date.now() + COUNTDOWN_MS;
    this.bcast({ t: 'start', settings: this.settings });
    this.push(); return true;
  }

  handleShot(from, c) {
    if (this.phase !== 'live') return;
    const a = this.players.get(from), v = this.players.get(c.tid), w = weaponById(c.w);
    if (!a || !v || !w || a === v || !a.alive || !v.alive) return;
    const now = Date.now();
    if (now - a.lastShot < Math.min(60, w.rate * 1000 * 0.5)) return;      // anti-spam
    a.lastShot = now;
    const max = w.dmg * (c.head ? w.head : 1) * 1.02;
    const dmg = Math.max(1, Math.min(Math.round(+c.dmg || 0), Math.round(max)));
    v.hp = Math.max(0, v.hp - dmg);
    let freeze = 0;
    if (w.freeze && now > v.immuneUntil) { freeze = w.freeze; v.immuneUntil = now + freeze + 2500; }
    this.sendTo(v.id, { t: 'hurt', from: a.id, dmg, head: !!c.head, freeze, w: w.id });
    if (v.hp <= 0) {
      v.alive = false; v.deaths++; v.respawnAt = now + RESPAWN_MS; a.kills++;
      this.bcast({ t: 'feed', k: a.id, v: v.id, w: w.id, head: !!c.head });
      if (a.kills >= this.settings.kills) { this.push(); this.end('bajas'); return; }
    }
    this.push();
  }

  end(why) {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    const list = [...this.players.values()].sort((x, y) => y.kills - x.kills || x.deaths - y.deaths);
    const top = list[0], tie = list[1] && list[1].kills === top.kills && list[1].deaths === top.deaths;
    this.bcast({ t: 'end', why, winner: tie ? null : top && top.id, players: list.map(p => ({ id: p.id, name: p.name, color: p.color, kills: p.kills, deaths: p.deaths })) });
  }

  backToLobby() { this.phase = 'lobby'; this.push(); }

  tick() {
    const now = Date.now();
    if (this.phase === 'countdown' && now >= this.liveAt) { this.phase = 'live'; this.endAt = now + this.settings.time * 1000; this.push(); }
    if (this.phase === 'live') {
      let ch = false;
      for (const p of this.players.values()) if (!p.alive && now >= p.respawnAt) { p.alive = true; p.hp = 100; ch = true; }
      if (now >= this.endAt) { this.end('tiempo'); return; }
      if (ch || now - this.lastSnap > 500) this.push();
    }
  }
}
