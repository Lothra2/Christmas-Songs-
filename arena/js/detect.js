/* Detección de personas en el video de la cámara con MediaPipe (EfficientDet-Lite0).
   Todo corre en el celular. Los archivos están en /vendor, sin depender de CDNs. */
import { COLORS } from './weapons.js';

let detector = null, loading = null, mode = 'GPU';
export const modelReady = () => !!detector;
export const delegateUsed = () => mode;

export function loadModel(onProgress = () => {}) {
  if (detector) return Promise.resolve(detector);
  if (loading) return loading;
  loading = (async () => {
    onProgress(0.03, 'Cargando motor de visión');
    const mod = await import('../vendor/vision_bundle.mjs');
    const url = new URL('../vendor/efficientdet_lite0.tflite', import.meta.url).href;
    const res = await fetch(url);
    if (!res.ok) throw new Error('modelo no encontrado');
    const total = +res.headers.get('content-length') || 7254339;
    const reader = res.body.getReader(), chunks = []; let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); got += value.length;
      onProgress(0.05 + 0.6 * Math.min(1, got / total), 'Descargando cerebro IA');
    }
    const buf = new Uint8Array(got); let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
    onProgress(0.7, 'Iniciando IA');
    const fileset = await mod.FilesetResolver.forVisionTasks(new URL('../vendor/wasm', import.meta.url).href);
    const mk = delegate => mod.ObjectDetector.createFromOptions(fileset, {
      baseOptions: { modelAssetBuffer: buf, delegate },
      runningMode: 'VIDEO', scoreThreshold: 0.42, maxResults: 6, categoryAllowlist: ['person'],
    });
    try { detector = await mk('GPU'); mode = 'GPU'; }
    catch (e) { console.warn('GPU no disponible, usando CPU', e); detector = await mk('CPU'); mode = 'CPU'; }
    onProgress(1, 'IA lista · ' + mode);
    return detector;
  })().catch(e => { loading = null; throw e; });
  return loading;
}

/* Color promedio del torso (RGB) para saber quién es quién cuando hay 3 o más jugadores */
const sm = document.createElement('canvas'); sm.width = sm.height = 12;
const sctx = sm.getContext('2d', { willReadFrequently: true });
function torsoRGB(video, d) {
  try {
    const sx = d.x + d.w * 0.30, sy = d.y + d.h * 0.25, sw = d.w * 0.40, sh = d.h * 0.30;
    if (sw < 2 || sh < 2) return null;
    sctx.drawImage(video, sx, sy, sw, sh, 0, 0, 12, 12);
    const a = sctx.getImageData(0, 0, 12, 12).data; let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < a.length; i += 4) { r += a[i]; g += a[i + 1]; b += a[i + 2]; n++; }
    return { r: r / n, g: g / n, b: b / n };
  } catch (e) { return null; }
}
function rgb2hsv({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return { h, s: mx ? d / mx : 0, v: mx };
}
/* ids: lista de ids de color presentes en la partida. Devuelve el id más parecido o null. */
export function classifyColor(rgb, ids) {
  if (!rgb) return null;
  const { h, s, v } = rgb2hsv(rgb);
  if (v < 0.16) return null;
  if (s < 0.22) return ids.includes('white') && v > 0.45 ? 'white' : null;
  let best = null, bd = 999;
  for (const id of ids) {
    const c = COLORS.find(x => x.id === id); if (!c || c.hue < 0) continue;
    let dh = Math.abs(h - c.hue); dh = Math.min(dh, 360 - dh);
    if (dh < bd) { bd = dh; best = id; }
  }
  return bd < 48 ? best : null;
}

export function startDetection(video, onDets) {
  let run = true, last = -1;
  const tick = () => {
    if (!run) return;
    if (detector && !document.hidden && video.readyState >= 2 && video.videoWidth && video.currentTime !== last) {
      last = video.currentTime;
      let res = null;
      try { res = detector.detectForVideo(video, performance.now()); } catch (e) { /* frame inválido */ }
      const now = performance.now();
      const dets = ((res && res.detections) || []).map(d => {
        const b = d.boundingBox, o = { x: b.originX, y: b.originY, w: b.width, h: b.height, score: d.categories[0].score, t: now };
        o.rgb = torsoRGB(video, o); return o;
      });
      onDets(dets);
    }
    setTimeout(tick, 28);
  };
  tick();
  return () => { run = false; };
}
