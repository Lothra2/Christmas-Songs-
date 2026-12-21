/* Kill cam: foto de la cámara + HUD en el momento de la baja, y collage para compartir al final. */

/* Captura lo que ve el jugador (video con zoom + canvas de efectos) con una franja de texto */
export function capture(g, title, sub, accent = '#ff3b4e', width = 520, quality = .62) {
  try {
    const W = g.W, H = g.H, k = width / W, cv = document.createElement('canvas');
    cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    const c = cv.getContext('2d'), v = g.video;
    c.fillStyle = '#05070d'; c.fillRect(0, 0, cv.width, cv.height);
    if (v.videoWidth) {
      const co = g.cover(), z = g.zoom;
      c.save(); c.scale(k, k); c.translate(W / 2, H / 2); c.scale(z, z); c.translate(-W / 2, -H / 2);
      c.drawImage(v, co.ox, co.oy, co.vw * co.s, co.vh * co.s); c.restore();
    }
    c.drawImage(g.cv, 0, 0, cv.width, cv.height);
    // franja inferior
    const bh = Math.round(cv.height * .2), y = cv.height - bh;
    const gr = c.createLinearGradient(0, y - 20, 0, cv.height); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.35, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,.9)');
    c.fillStyle = gr; c.fillRect(0, y - 20, cv.width, bh + 20);
    c.fillStyle = accent; c.fillRect(14, y + 6, 4, bh - 18);
    c.font = `800 ${Math.round(bh * .38)}px Rajdhani,system-ui,sans-serif`; c.fillStyle = '#fff'; c.textBaseline = 'top';
    c.fillText(title, 26, y + 4);
    c.font = `700 ${Math.round(bh * .22)}px Rajdhani,system-ui,sans-serif`; c.fillStyle = '#9fd9ea';
    c.fillText(sub, 26, y + 6 + bh * .42);
    c.font = `800 ${Math.round(bh * .2)}px Rajdhani,system-ui,sans-serif`; c.textAlign = 'right'; c.fillStyle = accent;
    c.fillText('ARCANA ARENA', cv.width - 14, y + 8);
    return cv.toDataURL('image/jpeg', quality);
  } catch (e) { console.warn('kill cam', e); return null; }
}

const loadImg = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });

/* Collage de hasta 6 fotos para compartir */
export async function collage(shots, title, sub) {
  const list = shots.slice(-6), cols = list.length > 3 ? 3 : Math.max(1, list.length), rows = Math.ceil(list.length / cols);
  const cw = 1080, cellW = cw / cols, imgs = await Promise.all(list.map(s => loadImg(s.img)));
  const cellH = cellW * (imgs[0] ? imgs[0].height / imgs[0].width : .56), head = 150;
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = Math.round(head + rows * cellH + 30);
  const c = cv.getContext('2d');
  const bg = c.createLinearGradient(0, 0, cw, cv.height); bg.addColorStop(0, '#07101f'); bg.addColorStop(1, '#16061a'); c.fillStyle = bg; c.fillRect(0, 0, cw, cv.height);
  c.font = '800 64px Rajdhani,system-ui,sans-serif'; c.fillStyle = '#00e5ff'; c.textAlign = 'center'; c.fillText(title, cw / 2, 78);
  c.font = '700 28px Rajdhani,system-ui,sans-serif'; c.fillStyle = '#c9dcef'; c.fillText(sub, cw / 2, 120);
  imgs.forEach((im, i) => { const x = (i % cols) * cellW, y = head + Math.floor(i / cols) * cellH; c.drawImage(im, x + 4, y + 4, cellW - 8, cellH - 8); });
  return new Promise(res => cv.toBlob(res, 'image/jpeg', .85));
}

export async function shareShots(shots, title, sub) {
  const blob = await collage(shots, title, sub);
  const file = new File([blob], 'arcana-arena.jpg', { type: 'image/jpeg' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Arcana Arena', text: sub }); return 'shared'; }
  } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'arcana-arena.jpg'; document.body.appendChild(a); a.click(); a.remove();
  return 'download';
}
