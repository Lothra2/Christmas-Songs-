/* Red en estrella: el anfitrión es el centro, los demás se conectan a él.
   Backend "peer": PeerJS (WebRTC), funciona entre celulares distintos, sin servidor propio.
   Backend "local": BroadcastChannel, solo para probar con dos pestañas del mismo navegador (?local=1). */

const PREFIX = 'arcana-arena-';
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:global.stun.twilio.com:3478' }] };

export const LOCAL = new URLSearchParams(location.search).has('local');

export class Net {
  constructor(h) { this.h = h; this.isHost = false; this.myId = null; this.code = null; this.conns = {}; this.open = false; }

  /* ---------- Anfitrión ---------- */
  host(code) {
    this.isHost = true; this.code = code; this.myId = 'host';
    return LOCAL ? this._hostLocal(code) : this._hostPeer(code);
  }
  _hostPeer(code) {
    return new Promise((res, rej) => {
      const peer = this.peer = new Peer(PREFIX + code, { config: ICE, debug: 0 });
      const to = setTimeout(() => rej(new Error('broker')), 12000);
      peer.on('open', () => { clearTimeout(to); this.open = true; res(); });
      peer.on('error', e => { clearTimeout(to); rej(new Error(e.type === 'unavailable-id' ? 'taken' : 'broker')); });
      peer.on('connection', conn => {
        conn.on('open', () => { this.conns[conn.peer] = conn; this.h.onJoin(conn.peer); });
        conn.on('data', d => this.h.onMsg(conn.peer, d));
        const gone = () => { if (this.conns[conn.peer]) { delete this.conns[conn.peer]; this.h.onLeave(conn.peer); } };
        conn.on('close', gone); conn.on('error', gone);
      });
      peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
    });
  }
  _hostLocal(code) {
    return new Promise(res => {
      const ch = this.ch = new BroadcastChannel(PREFIX + code);
      ch.onmessage = ev => {
        const m = ev.data;
        if (m.kind === 'hello') { this.conns[m.from] = true; ch.postMessage({ kind: 'ack', to: m.from }); this.h.onJoin(m.from); }
        else if (m.kind === 'bye') { if (this.conns[m.from]) { delete this.conns[m.from]; this.h.onLeave(m.from); } }
        else if (m.to === 'host') this.h.onMsg(m.from, m.msg);
      };
      this.open = true; res();
    });
  }

  /* ---------- Cliente ---------- */
  join(code) {
    this.code = code;
    return LOCAL ? this._joinLocal(code) : this._joinPeer(code);
  }
  _joinPeer(code) {
    return new Promise((res, rej) => {
      const peer = this.peer = new Peer(undefined, { config: ICE, debug: 0 });
      const to = setTimeout(() => rej(new Error('notfound')), 14000);
      peer.on('error', e => { clearTimeout(to); rej(new Error(e.type === 'peer-unavailable' ? 'notfound' : 'broker')); });
      peer.on('open', id => {
        this.myId = id;
        const conn = this.conn = peer.connect(PREFIX + code, { reliable: true, serialization: 'json' });
        conn.on('open', () => { clearTimeout(to); this.open = true; res(id); });
        conn.on('data', d => this.h.onMsg('host', d));
        conn.on('close', () => { this.open = false; this.h.onLeave('host'); });
        conn.on('error', () => { this.open = false; });
      });
    });
  }
  _joinLocal(code) {
    return new Promise((res, rej) => {
      const id = this.myId = 'c' + Math.random().toString(36).slice(2, 8);
      const ch = this.ch = new BroadcastChannel(PREFIX + code);
      const to = setTimeout(() => rej(new Error('notfound')), 2500);
      ch.onmessage = ev => {
        const m = ev.data;
        if (m.kind === 'ack' && m.to === id) { clearTimeout(to); this.open = true; res(id); }
        else if (m.to === id || m.to === '*') { if (m.msg) this.h.onMsg('host', m.msg); }
      };
      ch.postMessage({ kind: 'hello', from: id });
      addEventListener('pagehide', () => ch.postMessage({ kind: 'bye', from: id }));
    });
  }

  /* ---------- Envío ---------- */
  toHost(msg) {
    if (this.isHost) return this.h.onMsg('host', msg);        // anfitrión se habla a sí mismo
    if (!this.open) return;
    if (LOCAL) this.ch.postMessage({ from: this.myId, to: 'host', msg }); else this.conn && this.conn.send(msg);
  }
  toAll(msg) {                                                  // solo anfitrión
    if (LOCAL) { this.ch.postMessage({ from: 'host', to: '*', msg }); return; }
    for (const id in this.conns) try { this.conns[id].send(msg); } catch (e) {}
  }
  to(id, msg) {
    if (id === 'host') return this.h.onMsg('host', msg);
    if (LOCAL) { this.ch.postMessage({ from: 'host', to: id, msg }); return; }
    const c = this.conns[id]; if (c) try { c.send(msg); } catch (e) {}
  }
  close() {
    try { if (LOCAL && this.ch) { if (!this.isHost) this.ch.postMessage({ kind: 'bye', from: this.myId }); this.ch.close(); } } catch (e) {}
    try { this.peer && this.peer.destroy(); } catch (e) {}
    this.open = false; this.conns = {};
  }
}

export const makeCode = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.random() * A.length | 0]; return s; };
