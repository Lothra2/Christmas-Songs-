/* Orientación de la cámara en el mundo: hacia dónde apunta la cámara trasera.
   yaw = rumbo horizontal (grados, crece hacia la derecha), pitch = elevación (grados, + arriba).
   Fuente 1: deviceorientation (sin deriva). Fuente 2: integrar el giroscopio (devicemotion).
   En computadora no hay sensores: las flechas del teclado mueven la vista (útil para probar). */
const D = Math.PI / 180;
export const orient = { yaw: 0, pitch: 0, ok: false, src: 'none', lastOri: 0, lastEv: 0, perm: 'na' };
/* ¿Está llegando el sensor de movimiento ahora mismo? */
export const sensorLive = () => performance.now() - orient.lastEv < 1500;
/* Sin sensor: arrastrar el dedo mueve la vista (grados) */
export function lookBy(dyaw, dpitch) { orient.yaw += dyaw; orient.pitch = Math.max(-80, Math.min(80, orient.pitch + dpitch)); }

function fromAngles(a, b, g) {
  a *= D; b *= D; g *= D;
  const cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
  // dirección de la cámara trasera = -Z del dispositivo, en coordenadas de la Tierra (x este, y norte, z arriba)
  const x = -(cG * sA * sB + cA * sG), y = -(sA * sG - cA * cG * sB), z = -(cB * cG);
  return { yaw: Math.atan2(x, y) / D, pitch: Math.asin(Math.max(-1, Math.min(1, z))) / D };
}

let started = false, lastMotion = 0, off = 0;
const wrap180 = d => ((d % 360) + 540) % 360 - 180;
export function startOrient() {
  if (started) return; started = true;
  addEventListener('deviceorientation', e => {
    if (e.alpha == null || e.beta == null || e.gamma == null) return;
    const r = fromAngles(e.alpha, e.beta, e.gamma);
    if (Math.abs(r.pitch) > 84) return;                 // mirando al piso o al techo: el rumbo no es fiable
    // Al pasar de "sin sensor" o giroscopio a orientación absoluta, el rumbo sigue donde iba (sin saltos):
    // así los zombis y drones no se mueven de sitio si el sensor llega tarde o se interrumpe.
    if (orient.src !== 'ori') off = wrap180(orient.yaw - r.yaw);
    orient.yaw = r.yaw + off; orient.pitch = r.pitch; orient.ok = true; orient.src = 'ori'; orient.lastOri = orient.lastEv = performance.now();
  });
  addEventListener('devicemotion', e => {
    const now = performance.now(), dt = lastMotion ? Math.min(.1, (now - lastMotion) / 1000) : 0; lastMotion = now;
    if (now - orient.lastOri < 500) return;             // ya hay orientación absoluta
    const r = e.rotationRate; if (!r || r.beta == null) return;
    const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    let yr, pr;
    if (ang === 90) { yr = -r.beta; pr = -r.gamma; }
    else if (ang === 270 || ang === -90) { yr = r.beta; pr = r.gamma; }
    else { yr = -r.gamma; pr = r.beta; }
    orient.yaw += yr * dt; orient.pitch = Math.max(-80, Math.min(80, orient.pitch + pr * dt));
    orient.ok = true; orient.src = 'gyro'; orient.lastEv = now;
  });
  addEventListener('keydown', e => {
    const k = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 3], ArrowDown: [0, -3] }[e.key];
    if (!k) return; orient.yaw += k[0]; orient.pitch = Math.max(-80, Math.min(80, orient.pitch + k[1]));
  });
}

/* iPhone: hay que pedir permiso para movimiento y orientación (dentro de un toque) */
export async function askOrientPermission() {
  // Las dos llamadas salen en el mismo toque (antes de cualquier await): iOS las exige dentro del gesto
  const ask = E => { try { return E && typeof E.requestPermission === 'function' ? E.requestPermission() : null; } catch (e) { return Promise.resolve('denied'); } };
  const pm = ask(window.DeviceMotionEvent), po = ask(window.DeviceOrientationEvent);
  startOrient();
  if (!pm && !po) return orient.perm = 'na';
  const r = await Promise.all([pm, po].map(p => p ? Promise.resolve(p).catch(() => 'denied') : 'granted'));
  return orient.perm = r.includes('granted') ? 'granted' : 'denied';
}

export const wrap = d => ((d + 540) % 360) - 180;
