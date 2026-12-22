/* writes the geometry of each set for bake.py. usage: node dump.js <three.min.js> <outdir> [names] */
const fs = require('fs'), path = require('path'); globalThis.THREE = require(path.resolve(process.argv[2])); require('../sets.js');
const out = process.argv[3], names = process.argv.slice(4); fs.mkdirSync(out, { recursive: true });
const AVG = { plank: 0.86, grain: 0.88, check: 0.85, check2: 0.88, tile: 0.92, hex: 0.9, grass: 0.85, sand: 0.92, wicker: 0.8, shag: 0.9, weave: 0.92 };
for (const n of names.length ? names : SET_NAMES) {
  const s = buildSet(n), P = [], N = [], I = [], A = [], E = [], G = []; let g = 0;
  s.parts.forEach(p => { const m = SET_MATS[p.mat], c = new THREE.Color(m[0]).convertSRGBToLinear(), k = AVG[m[3]] || 0.95, o = p.dyn ? s.dyn[p.dyn] : [0, 0, 0], e = m[6] || (p.mat === 'ceil' && s.def.fill ? -1 : 0), b = P.length / 3; g++;
    for (let i = 0; i < p.pos.length; i += 3) { P.push(p.pos[i] + o[0], p.pos[i + 1] + o[1], p.pos[i + 2] + o[2]); N.push(p.nor[i], p.nor[i + 1], p.nor[i + 2]); A.push(c.r * k * p.col[i], c.g * k * p.col[i + 1], c.b * k * p.col[i + 2]); E.push(e); G.push(g); }
    for (const i of p.idx) I.push(i + b); });
  const w = (x, a) => fs.writeFileSync(out + '/' + n + '.' + x, Buffer.from(a.buffer)); w('pos', new Float32Array(P)); w('nor', new Float32Array(N)); w('alb', new Float32Array(A)); w('emi', new Float32Array(E)); w('grp', new Int32Array(G)); w('idx', new Int32Array(I));
  fs.writeFileSync(out + '/' + n + '.json', JSON.stringify({ sun: s.def.sun, sunC: s.def.sunC, sky: s.def.sky, fill: s.def.fill, open: !!s.def.open }));
  console.log(n, 'verts', s.count, 'tris', I.length / 3, 'nan', P.concat(N).filter(x => !(Math.abs(x) < 1e4)).length);
}
