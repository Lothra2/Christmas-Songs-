/* Estaciones QR: lector en vivo y hoja para imprimir.
   Códigos: AA:MED (botiquín), AA:AMMO (munición), AA:BASE-A / AA:BASE-B (bases), AA:FLAG-A / AA:FLAG-B (banderas). */
import qrcode from '../vendor/qrcode.mjs';

export const STATIONS = [
  { code: 'MED',    title: 'BOTIQUÍN',        icon: '✚', col: '#37e07a', note: 'Vida al máximo. Se recarga cada 30 s.' },
  { code: 'AMMO',   title: 'MUNICIÓN',        icon: '▮▮▮', col: '#ffd23b', note: 'Llena cargadores, mana y granadas. Cada 15 s.' },
  { code: 'BASE-A', title: 'BASE EQUIPO A',   icon: '⬢', col: '#ff3b4e', note: 'Reaparece aquí si tu sala usa reaparición en base.' },
  { code: 'BASE-B', title: 'BASE EQUIPO B',   icon: '⬢', col: '#3b8bff', note: 'Reaparece aquí si tu sala usa reaparición en base.' },
  { code: 'FLAG-A', title: 'BANDERA EQUIPO A', icon: '⚑', col: '#ff3b4e', note: 'Captura la bandera: el equipo B la roba, el A anota aquí.' },
  { code: 'FLAG-B', title: 'BANDERA EQUIPO B', icon: '⚑', col: '#3b8bff', note: 'Captura la bandera: el equipo A la roba, el B anota aquí.' },
];

function svgFor(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

/* Abre una página lista para imprimir (o guardar como PDF) */
export function openStationSheet() {
  const cards = STATIONS.map(s => `
    <div class="card" style="--c:${s.col}">
      <div class="top"><span class="ic">${s.icon}</span><b>${s.title}</b></div>
      <div class="qr">${svgFor('AA:' + s.code)}</div>
      <p>${s.note}</p>
      <small>ARCANA ARENA · AA:${s.code}</small>
    </div>`).join('');
  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Arcana Arena · Estaciones QR</title><style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#eef3f8;color:#0b1220}
header{padding:16px 20px;background:#05070d;color:#fff;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
header h1{margin:0;font-size:20px;letter-spacing:.12em}header p{margin:4px 0 0;color:#9fb4c8;font-size:13px}
header button{padding:10px 16px;border-radius:10px;border:0;background:#00e5ff;color:#001018;font-weight:800;letter-spacing:.1em;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;padding:20px}
.card{background:#fff;border-radius:16px;padding:16px;border:4px solid var(--c);break-inside:avoid;text-align:center}
.top{display:flex;align-items:center;justify-content:center;gap:8px;font-size:20px;letter-spacing:.08em}
.ic{color:var(--c);font-size:26px}.qr svg{width:100%;height:auto;max-width:260px}
p{font-size:13px;color:#33465c;margin:6px 0}small{color:#7a8ca0;letter-spacing:.1em;font-size:11px}
@media print{header{display:none}.grid{padding:0;grid-template-columns:repeat(2,1fr)}body{background:#fff}.card{page-break-inside:avoid}}
</style></head><body>
<header><div><h1>ESTACIONES QR · ARCANA ARENA</h1><p>Imprímelas y pégalas en la casa a la altura del pecho. En el juego, apunta la cámara al código para usarlo.</p></div><button onclick="print()">IMPRIMIR</button></header>
<div class="grid">${cards}</div></body></html>`;
  const blob = new Blob([html], { type: 'text/html' }), url = URL.createObjectURL(blob);
  const w = window.open(url, '_blank');
  if (!w) location.href = url;
}

/* ---------- Lector ---------- */
let jsqrP = null;
function loadJsQR() {
  if (window.jsQR) return Promise.resolve(window.jsQR);
  if (!jsqrP) jsqrP = new Promise((ok, ko) => { const s = document.createElement('script'); s.src = new URL('../vendor/jsQR.js', import.meta.url).href; s.onload = () => ok(window.jsQR); s.onerror = ko; document.head.appendChild(s); });
  return jsqrP;
}

/* Escanea ~3 veces por segundo. Llama onCode('MED') etc. Evita repetir el mismo código seguido. */
export function startQR(video, onCode) {
  let run = true, det = null, decode = null, last = '', lastT = 0;
  const cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true });
  (async () => {
    try {
      if ('BarcodeDetector' in window) {
        const f = await window.BarcodeDetector.getSupportedFormats();
        if (f.includes('qr_code')) det = new window.BarcodeDetector({ formats: ['qr_code'] });
      }
    } catch (e) { det = null; }
    if (!det) { try { decode = await loadJsQR(); } catch (e) { decode = null; } }
  })();
  const hit = raw => {
    if (!raw || !raw.startsWith('AA:')) return;
    const code = raw.slice(3).toUpperCase(), now = performance.now();
    if (code === last && now - lastT < 3500) return;
    last = code; lastT = now; onCode(code);
  };
  const tick = async () => {
    if (!run) return;
    try {
      if (!document.hidden && video.readyState >= 2 && video.videoWidth) {
        const vw = video.videoWidth, vh = video.videoHeight, s = Math.min(vw, vh) * .8, sx = (vw - s) / 2, sy = (vh - s) / 2, n = 360;
        if (det) {
          cv.width = cv.height = n; c.drawImage(video, sx, sy, s, s, 0, 0, n, n);
          const r = await det.detect(cv); if (r && r[0]) hit(r[0].rawValue);
        } else if (decode) {
          cv.width = cv.height = n; c.drawImage(video, sx, sy, s, s, 0, 0, n, n);
          const d = c.getImageData(0, 0, n, n), r = decode(d.data, n, n, { inversionAttempts: 'dontInvert' });
          if (r) hit(r.data);
        }
      }
    } catch (e) { /* frame inválido */ }
    if (run) setTimeout(tick, 330);
  };
  setTimeout(tick, 600);
  return () => { run = false; };
}

/* Brillo promedio de la cámara (0..255): sirve para saber si tapaste el lente */
const lc = document.createElement('canvas'); lc.width = lc.height = 12;
const lctx = lc.getContext('2d', { willReadFrequently: true });
export function cameraLuma(video) {
  try { lctx.drawImage(video, 0, 0, 12, 12); const a = lctx.getImageData(0, 0, 12, 12).data; let s = 0; for (let i = 0; i < a.length; i += 4) s += a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11; return s / (a.length / 4); }
  catch (e) { return 128; }
}
