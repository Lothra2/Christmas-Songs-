"""Synthesises the puppy's voice, water, brushes, places and music, and converts the CC0 effects.
Usage: python3 tools/sound.py <folder of @fastmotion/sfx sounds/> [name ...]   Needs numpy, scipy, ffmpeg."""
import os, subprocess, sys
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR = 44100; here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = here + '/snd/'; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7); TAU = 2 * np.pi
def T(d): return np.arange(int(SR * d)) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def res(x, f, bw):
    r = np.exp(-np.pi * bw / SR); return lfilter([1 - r], [1, -2 * r * np.cos(TAU * f / SR), r * r], x)
def curve(t, pts): return np.interp(t / t[-1], [p[0] for p in pts], [p[1] for p in pts])
def write(name, x, br=64, peak=0.9):
    x = np.asarray(x, float); x = x / (np.abs(x).max() + 1e-9) * peak; ch = 1 if x.ndim == 1 else 2
    raw = (x.T if ch == 2 else x).reshape(-1) if ch == 1 else x.T.reshape(-1)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-ar', '44100', '-b:a', f'{br}k', OUT + name + '.mp3'], input=raw.astype('<f4').tobytes(), check=True)
def room(x, d=0.16, mix=0.16):
    n = int(SR * d); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (n * 0.2)); ir = lp(ir, 5000); ir /= np.sqrt((ir ** 2).sum()); y = np.concatenate([x, np.zeros(n)]); w = fftconvolve(x, ir); y[:len(w)] += mix * w; return y

# ---- the dog: a glottal source with pitch arch, breath noise, and moving mouth formants ----
def voice(d, f, env, rough=0.0, breath=0.3, F=((700, 1150, 850), (1500, 2100, 1700), (3300, 3600, 3300)), BW=(170, 240, 420), G=(1, 0.75, 0.4), tilt=0.62, vib=0.0):
    t = T(d); f0 = curve(t, f) * (1 + vib * np.sin(TAU * 6.5 * t)); jit = lp(rng.standard_normal(len(t)), 60); jit /= np.abs(jit).max(); f0 = f0 * (1 + 0.018 * jit)
    ph = np.cumsum(f0) / SR; s = np.zeros(len(t))
    for h in range(1, 26):
        m = (h * f0 < 9000); s += m * (tilt ** (h - 1) if h < 6 else tilt ** 5 * (5 / h) ** 1.5) * np.sin(TAU * h * ph)
    if rough: s = s * (1 - rough * 0.5 + rough * 0.5 * np.sign(np.sin(TAU * ph * 0.5))) + rough * 0.4 * s * rng.standard_normal(len(t))
    e = curve(t, env); s = s * e + breath * hp(rng.standard_normal(len(t)), 500) * e ** 0.7
    y = np.zeros(len(t)); k = 3; w = [np.clip(1 - np.abs(t / t[-1] * 2 - i), 0, 1) for i in range(k)]
    for (fr, bw, g) in zip(F, BW, G):
        for i in range(k): y += g * w[i] * res(s, fr[i], bw) * (fr[i] / 900) ** 0.5
    return y + 0.12 * s
def bark(p, d=0.17, r=0.22): return room(voice(d, [(0, 430 * p), (0.18, 760 * p), (0.45, 640 * p), (1, 330 * p)], [(0, 0), (0.05, 1), (0.4, 0.85), (0.7, 0.3), (1, 0)], r, 0.35))
def gap(*xs):
    n = max(int(SR * a) + len(x) for a, x in xs); y = np.zeros(n)
    for a, x in xs: i = int(SR * a); y[i:i + len(x)] += x
    return y
def crunch(n, d, wet):
    t = T(d); y = np.zeros(len(t))
    for i in range(n):
        a = int(rng.uniform(0, d * 0.55) ** 1.0 * SR); L = int(SR * rng.uniform(0.004, 0.014)); b = rng.standard_normal(L) * np.exp(-np.arange(L) / (L * 0.25)); b = bp(np.concatenate([b, np.zeros(500)]), rng.uniform(900, 1800), rng.uniform(3500, 7000)) * rng.uniform(0.3, 1); e = min(len(y), a + len(b)); y[a:e] += b[:e - a]
    y += 0.5 * wet * bp(rng.standard_normal(len(t)), 500, 1600) * np.sin(np.pi * np.clip(t / (d * 0.6), 0, 1)) ** 2 * 0.4
    y += 0.5 * np.sin(TAU * (150 - 200 * t) * t) * np.exp(-t * 34); return y
def blip(f1, f2, d, k=9): t = T(d); f = np.linspace(f1, f2, len(t)); return np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / d * k * 0.5) * np.clip(t * 700, 0, 1)
def loopnoise(d, shape):  # noise that repeats without a seam
    n = int(SR * d); X = np.fft.rfft(rng.standard_normal(n)); fr = np.fft.rfftfreq(n, 1 / SR); return np.fft.irfft(X * shape(fr), n)
def band(c, w): return lambda f: np.exp(-(np.log2(np.maximum(f, 1) / c) / w) ** 2)
def sprinkle(y, n, make, lo=0.2):
    for _ in range(n):
        b = make() * rng.uniform(lo, 1); i = (rng.integers(0, len(y)) + np.arange(len(b))) % len(y); y[i] += b
    return y
def pad_loop(y): m = int(SR * 0.1); return np.concatenate([y[..., -m:], y, y[..., :m]], axis=-1)  # sounds.js loops from 0.05 s for the true length

SY = {}
def sy(f): SY[f.__name__] = f; return f
@sy
def bark1(): return gap((0, bark(1.0)), (0.19, bark(0.93, 0.18)))
@sy
def bark2(): return gap((0, bark(1.12, 0.15)))
@sy
def bark3(): return gap((0, bark(0.95, 0.15)), (0.17, bark(1.05, 0.15)), (0.36, bark(1.0, 0.2)))
@sy
def yip(): return room(voice(0.12, [(0, 700), (0.25, 1250), (1, 820)], [(0, 0), (0.08, 1), (0.5, 0.6), (1, 0)], 0, 0.15))
@sy
def yip2(): return gap((0, room(voice(0.1, [(0, 800), (0.3, 1150), (1, 900)], [(0, 0), (0.1, 1), (1, 0)], 0, 0.12))), (0.13, room(voice(0.13, [(0, 900), (0.3, 1420), (1, 950)], [(0, 0), (0.1, 1), (1, 0)], 0, 0.12))))
@sy
def whine(): return room(voice(0.85, [(0, 720), (0.3, 1080), (0.6, 1180), (1, 760)], [(0, 0), (0.15, 0.7), (0.6, 1), (1, 0)], 0, 0.05, tilt=0.32, vib=0.02))
@sy
def happy(): return gap((0, voice(0.3, [(0, 560), (0.4, 900), (1, 700)], [(0, 0), (0.2, 1), (1, 0)], 0, 0.1, tilt=0.4)), (0.26, bark(1.15, 0.13)))
@sy
def growl(): return room(voice(0.75, [(0, 120), (0.5, 155), (1, 125)], [(0, 0), (0.2, 1), (0.8, 0.9), (1, 0)], 0.75, 0.5, F=((500, 650, 520), (1200, 1400, 1200), (2600, 2700, 2600))))
@sy
def howl(): return room(voice(1.5, [(0, 380), (0.22, 700), (0.7, 730), (1, 480)], [(0, 0), (0.15, 0.9), (0.75, 1), (1, 0)], 0, 0.06, F=((480, 620, 430), (900, 1050, 850), (2700, 2800, 2700)), tilt=0.42, vib=0.012), 0.5, 0.3)
@sy
def pant(): 
    y = np.zeros(int(SR * 1.2))
    for i in range(4):
        d = 0.24; t = T(d); n = rng.standard_normal(len(t)); c = 1500 if i % 2 else 2300; b = (bp(n, c * 0.6, c * 1.5) + 0.3 * bp(n, 3500, 6500)) * np.sin(np.pi * t / d) ** 1.6 * (1 if i % 2 else 0.7); a = int(SR * 0.3 * i); y[a:a + len(b)] += b
    return y
@sy
def yawn(): return room(voice(0.95, [(0, 520), (0.35, 760), (1, 300)], [(0, 0), (0.25, 1), (0.6, 0.7), (1, 0)], 0, 0.3, F=((500, 900, 500), (1300, 1700, 1000), (2900, 3000, 2800)), tilt=0.4))
@sy
def snore():
    t = T(1.5); n = rng.standard_normal(len(t)); a = np.sin(np.pi * np.clip(t / 0.75, 0, 1)) ** 1.5; x = bp(n, 180, 700) * (0.55 + 0.45 * np.sin(TAU * 27 * t)) * a; b = np.sin(np.pi * np.clip((t - 0.85) / 0.6, 0, 1)) ** 1.5; return x + 0.35 * bp(n, 900, 2400) * b
@sy
def sneeze(): return gap((0, 0.35 * voice(0.22, [(0, 600), (1, 900)], [(0, 0), (0.8, 1), (1, 0)], 0, 0.4)), (0.24, room(bp(rng.standard_normal(int(SR * 0.16)), 1800, 7500) * np.exp(-T(0.16) * 26) + 0.8 * voice(0.16, [(0, 900), (1, 420)], [(0, 0), (0.05, 1), (1, 0)], 0.1, 1.2))))
@sy
def burp(): return room(voice(0.32, [(0, 150), (0.4, 190), (1, 110)], [(0, 0), (0.15, 1), (0.8, 0.8), (1, 0)], 0.5, 0.15, F=((420, 720, 500), (1100, 1350, 1000), (2500, 2600, 2500))))
@sy
def gulp(): return blip(220, 520, 0.12, 5) + 0.3 * bp(rng.standard_normal(int(SR * 0.12)), 300, 900) * np.exp(-T(0.12) * 30)
for i, (n, w) in enumerate([(11, 0.5), (14, 0.7), (9, 1.0)]): SY['munch%d' % (i + 1)] = (lambda n=n, w=w: crunch(n, 0.2, w))
@sy
def lap1(): return 0.8 * blip(420, 1150, 0.07, 7) + 0.35 * bp(rng.standard_normal(int(SR * 0.07)), 1200, 4000) * np.exp(-T(0.07) * 60)
@sy
def lap2(): return 0.8 * blip(520, 1500, 0.06, 7) + 0.35 * bp(rng.standard_normal(int(SR * 0.06)), 1500, 5000) * np.exp(-T(0.06) * 60)
@sy
def step(): t = T(0.09); return 0.8 * np.sin(TAU * 95 * t) * np.exp(-t * 60) + 0.25 * bp(rng.standard_normal(len(t)), 500, 2600) * np.exp(-t * 80)
@sy
def squeak(): t = T(0.17); f = curve(t, [(0, 900), (0.35, 1750), (0.6, 1650), (1, 1150)]); p = TAU * np.cumsum(f) / SR; return (np.sin(p) + 0.45 * np.sin(2 * p) + 0.25 * np.sin(3 * p)) * curve(t, [(0, 0), (0.08, 1), (0.7, 0.8), (1, 0)])
@sy
def shake(): t = T(0.9); n = rng.standard_normal(len(t)); return (hp(n, 1400) * 0.5 + bp(n, 250, 900)) * (0.35 + 0.65 * np.abs(np.sin(TAU * 5.7 * t)) ** 2) * curve(t, [(0, 0), (0.12, 1), (0.75, 0.9), (1, 0)])
# loops, no seam
@sy
def l_shower(): y = loopnoise(3, lambda f: band(3200, 1.5)(f) + 0.45 * band(700, 0.9)(f)); y /= y.std(); return pad_loop(sprinkle(y * 0.5, 420, lambda: 1.1 * blip(rng.uniform(900, 2600), rng.uniform(2000, 4200), rng.uniform(0.012, 0.04), 8)))
@sy
def l_soap():
    y = loopnoise(2, band(2600, 1.0)); y /= y.std(); t = np.arange(len(y)) / SR; y *= 0.10 + 0.22 * np.abs(np.sin(TAU * 1.5 * t)) ** 1.5; return pad_loop(sprinkle(y, 230, lambda: 0.5 * blip(rng.uniform(500, 1500), rng.uniform(1200, 3600), rng.uniform(0.012, 0.035), 7)))
@sy
def l_towel(): y = loopnoise(2, lambda f: band(1100, 1.1)(f) + 0.3 * band(4500, 0.8)(f)); t = np.arange(len(y)) / SR; return pad_loop(y / y.std() * (0.12 + 0.88 * np.abs(np.sin(TAU * 1.5 * t)) ** 1.6))
@sy
def l_pour():  # a jug into a bowl: a soft rush, and many round bubbles that ring as they close
    y = loopnoise(2, lambda f: 0.5 * band(900, 0.9)(f) + 0.22 * band(3200, 0.8)(f)); t = np.arange(len(y)) / SR; y = y / y.std() * (0.62 + 0.22 * np.sin(TAU * 4.5 * t) + 0.16 * np.sin(TAU * 7 * t + 1))
    return pad_loop(sprinkle(y, 95, lambda: 4.2 * (lambda f: blip(f, f * rng.uniform(1.25, 1.7), rng.uniform(0.03, 0.075), 7))(rng.uniform(380, 1150)), 0.15))
def kib(seed):  # dry pieces on a ceramic bowl
    y = np.zeros(int(SR * 0.16))
    for a in (0, 0.032 + 0.01 * seed, 0.07):
        L = int(SR * 0.05); t = np.arange(L) / SR; f = 2300 + 420 * seed + rng.uniform(-200, 200); b = (np.sin(TAU * f * t) * 0.5 + np.sin(TAU * f * 1.83 * t) * 0.25) * np.exp(-t * 170) + 0.6 * bp(rng.standard_normal(L), 1200, 5200) * np.exp(-t * 260); i = int(a * SR); y[i:i + L] += b * (1 if a == 0 else 0.45)
    return y
for i in (1, 2): SY['kib%d' % i] = (lambda i=i: kib(i))
@sy
def l_brush(): y = loopnoise(2, band(4200, 0.8)); t = np.arange(len(y)) / SR; y = y / y.std() * (0.05 + 0.95 * np.maximum(0, np.sin(TAU * 1.5 * t)) ** 1.3); return pad_loop(sprinkle(y, 240, lambda: 1.2 * hp(rng.standard_normal(180), 3000) * np.exp(-np.arange(180) / 30)))
@sy
def l_park():
    y = 0.05 * (lambda q: q / q.std())(loopnoise(14, band(420, 1.0)))
    def bird():
        n = rng.integers(2, 6); f = rng.uniform(2300, 4600); return gap(*[(i * rng.uniform(0.09, 0.15), blip(f * rng.uniform(0.9, 1.15), f * rng.uniform(1.0, 1.5), rng.uniform(0.05, 0.11), 4)) for i in range(n)])
    return pad_loop(sprinkle(y, 15, lambda: 0.35 * room(bird(), 0.5, 0.5), 0.15))
@sy
def l_beach(): n = int(SR * 12); t = np.arange(n) / SR; a = 0.18 + 0.82 * np.maximum(0, np.sin(TAU * t / 6)) ** 2.2; y = loopnoise(12, band(900, 1.7)); return pad_loop(y / y.std() * a)
@sy
def l_night():
    y = 0.02 * (lambda q: q / q.std())(loopnoise(9, band(300, 1)))
    def cr(): f = rng.uniform(3900, 4500); return gap(*[(i * 0.045, blip(f, f * 1.01, 0.03, 4)) for i in range(5)])
    return pad_loop(sprinkle(y, 16, lambda: 0.2 * cr()))

# ---- music ----
def ks(f, d, bright=0.5, damp=0.996):  # plucked string. The averaging filter adds half a sample of delay
    N = SR / f - 0.5; n = int(SR * d); k = int(N); fr = N - k; ex = rng.uniform(-1, 1, k + 1); ex = lp(ex, 1200 + 7000 * bright, 1); x = np.zeros(n); m = min(n, k + 1); x[:m] = ex[:m]
    a = np.zeros(k + 3); a[0] = 1; w = 0.5; a[k] -= damp * (1 - w) * (1 - fr); a[k + 1] -= damp * ((1 - w) * fr + w * (1 - fr)); a[k + 2] -= damp * w * fr; y = lfilter([1], a, x); return y * np.minimum(1, (n - np.arange(n)) / (SR * 0.03))
def pluck(f, d): return 0.8 * ks(f, min(1.6, d + 0.8), 0.45, 0.9955)
def pizz(f, d): t = T(0.5); return 0.9 * ks(f, 0.5, 0.2, 0.985)
def harp(f, d): return 0.75 * ks(f, 2.6, 0.35, 0.9985)
def modal(parts, dec):
    def g(f, d): t = T(dec); return sum(a * np.sin(TAU * f * r * t) * np.exp(-t * k) for r, a, k in parts) * np.clip(t * 900, 0, 1) * 0.5
    return g
marimba = modal([(1, 1, 5.5), (3.93, 0.28, 16), (9.4, 0.08, 40)], 1.0); glock = modal([(1, 0.7, 3.2), (2.76, 0.3, 6), (5.4, 0.14, 12)], 1.8); mbox = modal([(1, 0.8, 2.6), (2.0, 0.12, 4), (3.01, 0.3, 5.5), (6.2, 0.08, 14)], 2.2)
def bass(f, d): t = T(d); return (np.sin(TAU * f * t) + 0.35 * np.sin(TAU * 2 * f * t) + 0.12 * np.sin(TAU * 3 * f * t)) * np.clip(t * 200, 0, 1) * np.exp(-t * 1.6) * np.clip((d - t) * 60, 0, 1) * 0.7
def flute(f, d): t = T(d); v = 1 + 0.006 * np.sin(TAU * 5.3 * t) * np.clip(t * 3 - 0.5, 0, 1); p = TAU * f * np.cumsum(v) / SR; e = np.clip(t * 18, 0, 1) * np.clip((d - t) * 14, 0, 1); return e * (np.sin(p) + 0.22 * np.sin(2 * p) + 0.09 * np.sin(3 * p) + 0.05 * bp(rng.standard_normal(len(t)), min(f * 1.5, 6000), min(f * 4, 14000))) * 0.42
def brass(f, d): t = T(d); e = np.clip(t * 26, 0, 1) * np.clip((d - t) * 18, 0, 1); p = TAU * f * t; return e * sum(np.sin(h * p + 0.1 * h) / h ** (1.25 + 0.5 * np.exp(-t * 14)) for h in range(1, 10)) * 0.34
def pad(f, d): t = T(d); e = np.clip(t * 2.2, 0, 1) * np.clip((d - t) * 2.2, 0, 1); return e * sum(np.sin(TAU * f * q * h * t + q * 9 * h) / h ** 2 for q in (0.997, 1, 1.003) for h in (1, 2, 3, 4)) * 0.11
def kick(): t = T(0.28); return np.sin(TAU * np.cumsum(48 + 110 * np.exp(-t * 38)) / SR) * np.exp(-t * 13)
def snare(): t = T(0.18); return 0.5 * bp(rng.standard_normal(len(t)), 1200, 7500) * np.exp(-t * 26) + 0.35 * np.sin(TAU * 190 * t) * np.exp(-t * 32)
def clap(): t = T(0.16); return 0.6 * bp(rng.standard_normal(len(t)), 900, 3800) * (np.exp(-t * 32) + 0.7 * np.exp(-np.abs(t - 0.012) * 260))
def shk(): t = T(0.07); return 0.3 * hp(rng.standard_normal(len(t)), 5200) * np.sin(np.pi * t / 0.07) ** 1.4
def tri(): t = T(0.5); return 0.2 * (np.sin(TAU * 4700 * t) + 0.7 * np.sin(TAU * 7130 * t)) * np.exp(-t * 9)
def sleigh(): t = T(0.12); return 0.35 * hp(rng.standard_normal(len(t)), 6000) * np.exp(-t * 32) + 0.1 * sum(np.sin(TAU * f * t) for f in (5200, 6100, 7350)) * np.exp(-t * 24)
def wood(): t = T(0.06); return 0.5 * np.sin(TAU * 1050 * t) * np.exp(-t * 90)
NN = {'c': 0, 'd': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11}
def hz(n):
    s = NN[n[0]]; r = n[1:]
    while r and r[0] in '#-': s += 1 if r[0] == '#' else -1; r = r[1:]
    return 440 * 2 ** ((s + 12 * (int(r) + 1) - 69) / 12)
CH = {'C': 'c e g', 'Am': 'a c e', 'F': 'f a c', 'G': 'g b d', 'Dm': 'd f a', 'Em': 'e g b', 'G7': 'g b f', 'E': 'e g# b', 'D': 'd f# a', 'Fm': 'f a- c', 'B-': 'b- d f', 'D7': 'd f# c', 'C7': 'c e b-', 'A7': 'a c# g', 'Bm': 'b d f#', 'Cadd': 'c e g'}
def chord(name, o):
    out = []; last = -1
    for q in CH[name].split(): k = (NN[q[0]] + q.count('#') - q.count('-')) % 12; k0 = k + 12 * (o + 1); 
    for q in CH[name].split():
        k = (NN[q[0]] + q.count('#') - q.count('-')) % 12 + 12 * (o + 1)
        while k <= last: k += 12
        last = k; out.append(440 * 2 ** ((k - 69) / 12))
    return out
class Song:
    def __init__(s, bpm, beats): s.b = 60 / bpm; s.n = int(SR * s.b * beats); s.beats = beats; s.dry = np.zeros((2, s.n)); s.wet = np.zeros((2, s.n))
    def put(s, x, beat, v=1, pan=0, wet=0.25):
        i = (int(beat * s.b * SR) + np.arange(len(x))) % s.n; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        np.add.at(s.dry[0], i, x * v * l); np.add.at(s.dry[1], i, x * v * r); np.add.at(s.wet[0], i, x * v * wet * l); np.add.at(s.wet[1], i, x * v * wet * r)
    def tune(s, ins, txt, start=0, v=1, pan=0, wet=0.3, oct=0):  # "g4:1 a4:.5 -:1"
        b = start
        for w in txt.split():
            n, d = (w.split(':') + ['1'])[:2]; d = float(d)
            if n != '-': s.put(ins(hz(n) * 2 ** oct, d * s.b * 0.95), b + rng.uniform(-0.008, 0.008), v * rng.uniform(0.88, 1), pan, wet)
            b += d
        if (b - start) % 4 > 0.01 or b > s.beats + 4: print('  tune length', b - start, 'from', start, 'of', s.beats)
        return b
    def done(s, dec=1.4):
        n = int(SR * dec * 1.6); out = []
        for c in range(2):
            ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 4.2 / dec); ir = lp(hp(ir, 220), 6000); ir /= np.sqrt((ir ** 2).sum()); w = np.zeros(s.n); full = fftconvolve(s.wet[c], ir)
            for i in range(0, len(full), s.n): q = full[i:i + s.n]; w[:len(q)] += q
            out.append(s.dry[c] + 1.1 * w)
        y = np.array(out); y = y - y.mean(1, keepdims=True); y = np.tanh(y / np.abs(y).max() * 1.7) / 1.7; return pad_loop(y)
MU = {}
def mu(f): MU[f.__name__] = f; return f
def strum(s, prog, pat, per=4, o=4, v=0.22, ins=pluck):
    for bar, c in enumerate(prog):
        ns = chord(c, o)
        for at, up in pat:
            for i, f in enumerate(ns[::-1] if up else ns): s.put(ins(f, 0.5), bar * per + at + i * 0.022, v * (0.7 if up else 1), -0.35, 0.2)
@mu
def m_home():
    s = Song(98, 64); P = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C', 'C']; strum(s, P, [(0, 0), (1, 0), (1.5, 1), (2.5, 1), (3, 0), (3.5, 1)])
    for i, c in enumerate(P): r = chord(c, 2)[0]; s.put(bass(r, s.b * 1.4), i * 4, 0.5); s.put(bass(r * 1.5, s.b * 0.9), i * 4 + 2, 0.36); s.put(bass(r, s.b * 0.5), i * 4 + 3.5, 0.3)
    A = 'g4:.5 c5:.5 e5:1 d5:.5 c5:.5 a4:1  a4:.5 c5:.5 e5:1 g5:1 e5:1  f5:.5 e5:.5 d5:.5 c5:.5 a4:1 c5:1  d5:2 -:1 g4:1 '
    B = 'g4:.5 c5:.5 e5:1 d5:.5 c5:.5 e5:1  g5:1 e5:.5 d5:.5 b4:1 e5:1  a5:.5 g5:.5 f5:.5 e5:.5 d5:1 c5:1  d5:.5 e5:.5 d5:1 -:2 '
    s.tune(marimba, A + B, 0, 0.62, 0.15); s.tune(flute, 'e5:1.5 c5:.5 a4:2 f5:1.5 e5:.5 c5:2 e5:1 d5:.5 c5:.5 g4:2 b4:1 c5:1 d5:2 a4:.5 c5:.5 f5:1 e5:.5 d5:.5 c5:1 b4:.5 d5:.5 g5:1 f5:.5 e5:.5 d5:1 c5:3 -:1 -:4', 32, 0.4, 0.2, 0.4)
    s.tune(glock, '-:7 g5:.5 e5:.5 -:7 g5:.5 b5:.5 -:7 e6:.5 d6:.5 -:6 g5:.5 b5:.5 d6:1', 0, 0.2, 0.5, 0.5); s.tune(marimba, 'c4:.5 g4:.5 e4:.5 g4:.5 ' * 2 + '-:28', 60, 0.3)
    for b in range(64): s.put(shk(), b + 0.5, 0.45, 0.4, 0.1); s.put(shk(), b, 0.2, 0.4, 0.1); (b % 4 in (1, 3)) and s.put(clap(), b, 0.16, -0.1, 0.35); (b % 2 == 0) and s.put(kick(), b, 0.34, 0, 0.04)
    return s.done()
@mu
def m_story():
    s = Song(76, 48); P = ['C', 'Em', 'F', 'C', 'Am', 'Em', 'F', 'G', 'F', 'Fm', 'C', 'G']
    for i, c in enumerate(P):
        for f in chord(c, 3) + [chord(c, 3)[0] / 2]: s.put(pad(f, s.b * 4.6), i * 4 - 0.2, 0.75, 0, 0.5)
        n = chord(c, 4); a = [n[0] / 2, n[0], n[1], n[2], n[0] * 2, n[2], n[1], n[0]]
        for j, f in enumerate(a): s.put(harp(f, 1), i * 4 + j * 0.5, 0.26, -0.3 + j * 0.09, 0.45)
    s.tune(mbox, 'g5:1.5 e5:.5 c5:2 b5:1.5 g5:.5 e5:2 a5:1 g5:.5 f5:.5 e5:1 c5:1 e5:3 g5:1 c6:1.5 b5:.5 a5:2 g5:1.5 e5:.5 b4:2 a4:1 c5:1 f5:1 a5:1 g5:3 g5:1 a5:1.5 g5:.5 f5:2 g#5:1.5 f5:.5 c5:2 e5:1 g5:1 c6:2 b5:4', 0, 0.4, 0.15, 0.6)
    s.tune(flute, '-:16 e5:3 c5:1 b4:4 a4:2 c5:2 d5:4 c5:4 c5:4 e5:4 d5:4', 0, 0.26, -0.1, 0.6); return s.done(2.4)
@mu
def m_play():
    s = Song(136, 64); P = ['C', 'F', 'G', 'C', 'Am', 'F', 'G', 'G', 'F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'G']; strum(s, P, [(0.5, 0), (1.5, 0), (2.5, 0), (3.5, 0)], v=0.24)
    for i, c in enumerate(P):
        r = chord(c, 2)[0]
        for b, k in ((0, 1), (1, 1.5), (2, 1), (3, 1.5)): s.put(bass(r * k, s.b * 0.7), i * 4 + b, 0.52)
    s.tune(marimba, 'g5:.5 g5:.5 e5:.5 g5:.5 c6:1 g5:1 a5:.5 a5:.5 f5:.5 a5:.5 c6:1 a5:1 b5:.5 a5:.5 g5:.5 f5:.5 d5:1 g5:1 e5:.5 g5:.5 c6:1 -:2 c6:.5 b5:.5 a5:.5 e5:.5 a5:1 c6:1 a5:.5 g5:.5 f5:.5 c5:.5 f5:1 a5:1 g5:.5 a5:.5 b5:.5 c6:.5 d6:1 b5:1 g5:1 -:3', 0, 0.55, 0.1)
    s.tune(brass, 'a4:1 c5:1 f5:1.5 e5:.5 d5:1 b4:1 g4:2 g4:1 b4:1 e5:1.5 d5:.5 c5:3 -:1 f5:1 e5:1 c5:1 a4:1 b4:1 d5:1 g5:2 e5:2 c5:2 d5:2 -:2', 32, 0.42, 0, 0.35); s.tune(glock, '-:3 c6:.5 a5:.5 -:3 b5:.5 g5:.5 -:3 g5:.5 e5:.5 -:3 e6:.5 c6:.5 -:3 c6:.5 a5:.5 -:3 b5:.5 d6:.5 -:2 c6:.5 e6:.5 g6:1 -:4', 32, 0.22, 0.5, 0.4)
    for b in range(64): s.put(kick(), b, 0.62 if b % 2 == 0 else 0.4, 0, 0.03); s.put(shk(), b + 0.5, 0.5, 0.4, 0.05); s.put(shk(), b, 0.25, 0.4, 0.05); (b % 2) and s.put(snare(), b, 0.34, 0, 0.15); (b % 8 == 7) and [s.put(wood(), b + q, 0.3, -0.4, 0.2) for q in (0, 0.5, 0.75)]
    return s.done(1.0)
@mu
def m_battle():
    s = Song(144, 64); P = ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'E', 'F', 'G', 'Am', 'C', 'F', 'G', 'E', 'E']
    for i, c in enumerate(P):
        r = chord(c, 2)[0]; n = chord(c, 4)
        for q in range(8): s.put(pizz(r * (2 if q % 4 == 3 else 1), 0.3), i * 4 + q * 0.5, 0.6, -0.15, 0.12); s.put(pizz(n[(q * 2) % 3], 0.3), i * 4 + q * 0.5 + 0.25, 0.24, 0.4, 0.2)
        for f in chord(c, 3): s.put(pad(f, s.b * 4.2), i * 4, 0.5, 0, 0.4)
    s.tune(brass, 'a4:1 a4:.5 b4:.5 c5:1 e5:1 d5:.5 c5:.5 b4:.5 c5:.5 a4:2 f4:1 a4:1 c5:1.5 a4:.5 b4:1 d5:1 g4:2 a4:1 a4:.5 b4:.5 c5:1 e5:1 a5:1.5 g5:.5 e5:2 f5:1 e5:1 d5:1 c5:1 b4:2 g#4:2 a5:1.5 g5:.5 f5:1 c5:1 b4:1 d5:1 g5:2 e5:1.5 d5:.5 c5:1 a4:1 c5:1 e5:1 g5:2 f5:1 a5:1 c6:1.5 a5:.5 b5:1 g5:1 d5:2 e5:2 g#5:2 b5:3 -:1', 0, 0.5, 0, 0.35)
    for b in range(64): s.put(kick(), b, 0.7, 0, 0.05); (b % 4 == 3) and s.put(kick(), b + 0.5, 0.5); (b % 2) and s.put(snare(), b, 0.42, 0, 0.2); [s.put(shk(), b + q, 0.3, 0.4, 0.05) for q in (0, 0.25, 0.5, 0.75)]; (b % 16 == 0) and s.put(tri(), b, 0.5, 0.3, 0.5)
    return s.done(1.4)
@mu
def m_shop():
    s = Song(112, 48); P = ['C', 'A7', 'Dm', 'G7', 'Em', 'A7', 'Dm', 'G7', 'F', 'Fm', 'C', 'G7']; strum(s, P, [(0, 0), (1.5, 0), (2.5, 1), (3.5, 0)], v=0.2)
    for i, c in enumerate(P): r = chord(c, 2)[0]; s.put(bass(r, s.b * 1.3), i * 4, 0.5); s.put(bass(r * 1.5, s.b * 0.4), i * 4 + 1.5, 0.35); s.put(bass(r * 1.5, s.b * 1.2), i * 4 + 2, 0.42); s.put(bass(r, s.b * 0.4), i * 4 + 3.5, 0.32)
    s.tune(marimba, 'e5:.75 g5:.75 e5:.5 c5:1 -:1 c#5:.75 e5:.75 a5:.5 g5:2 f5:.75 a5:.75 f5:.5 d5:1 -:1 b4:.75 d5:.75 f5:.5 e5:.5 d5:.5 b4:1 g5:.75 b5:.75 g5:.5 e5:1 -:1 g5:.75 e5:.75 c#5:.5 a4:2 d5:.5 e5:.5 f5:.5 a5:.5 c6:1 a5:1 g5:3 -:1 a5:1.5 c6:.5 a5:1 f5:1 g#5:1.5 c6:.5 g#5:1 f5:1 g5:.75 e5:.75 c5:.5 e5:1 g5:1 f5:.5 e5:.5 d5:1 b4:1 -:1', 0, 0.52, 0.15)
    s.tune(glock, '-:6 e6:.5 c#6:.5 a5:1 -:22 d6:.5 b5:.5 g5:1 -:12 g5:.5 b5:.5 d6:.5 f6:.5 -:2', 0, 0.2, 0.5, 0.5)
    for b in range(48): s.put(shk(), b, 0.3, 0.4, 0.1); s.put(shk(), b + 0.5, 0.42, 0.4, 0.1); (b % 4 in (0, 2)) and s.put(kick(), b, 0.3)
    for b in range(0, 48, 8): [s.put(wood(), b + q, 0.26, -0.4, 0.25) for q in (0, 1.5, 3, 5, 6.5)]
    return s.done()
@mu
def m_night():  # Brahms' lullaby, public domain
    s = Song(66, 48); P = ['C', 'C', 'C', 'G7', 'G7', 'G7', 'G7', 'C', 'F', 'C', 'G7', 'C', 'F', 'C', 'G7', 'C']
    for i, c in enumerate(P):
        n = chord(c, 3); s.put(harp(n[0], 1), i * 3, 0.36, -0.2, 0.5); s.put(harp(n[1] * 1, 1), i * 3 + 1, 0.24, -0.1, 0.5); s.put(harp(n[2], 1), i * 3 + 2, 0.24, 0, 0.5)
        for f in n: s.put(pad(f, s.b * 3.4), i * 3, 0.4, 0, 0.5)
    s.tune(mbox, 'e5:.5 e5:.5 g5:2 e5:.5 e5:.5 g5:1 -:1 e5:.5 g5:.5 c6:1 b5:1 a5:1 a5:1 g5:1 d5:.5 e5:.5 f5:1 d5:1 d5:.5 e5:.5 f5:2 d5:.5 f5:.5 b5:.5 a5:.5 g5:1 b5:1 c6:2 c5:.5 c5:.5 c6:2 a5:.5 f5:.5 g5:2 e5:.5 c5:.5 f5:1 g5:1 a5:1 g5:2 c5:.5 c5:.5 c6:2 a5:.5 f5:.5 g5:2 e5:.5 c5:.5 f5:1 e5:1 d5:1 c5:2', 47, 0.5, 0.1, 0.6); return s.done(2.2)
@mu
def m_xmas():  # Jingle Bells, James Pierpont 1857, public domain
    s = Song(116, 128); V = ['C', 'C', 'C', 'F', 'F', 'G', 'G7', 'C'] + ['C', 'C', 'C', 'F', 'F', 'G', 'G7', 'C']; R = ['C', 'C', 'C', 'C', 'F', 'C', 'D7', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G7', 'C']; P = V + R; strum(s, P, [(1, 0), (3, 0)], v=0.26)
    for i, c in enumerate(P): r = chord(c, 2)[0]; s.put(bass(r, s.b * 0.9), i * 4, 0.52); s.put(bass(r * 1.5, s.b * 0.9), i * 4 + 2, 0.44)
    v1 = 'g4:1 e5:1 d5:1 c5:1 g4:3 g4:.5 g4:.5 g4:1 e5:1 d5:1 c5:1 a4:4 a4:1 f5:1 e5:1 d5:1 b4:4 g5:1 g5:1 f5:1 d5:1 e5:4 '; v2 = 'g4:1 e5:1 d5:1 c5:1 g4:4 g4:1 e5:1 d5:1 c5:1 a4:3 a4:1 a4:1 f5:1 e5:1 d5:1 g5:1 g5:1 g5:1 g5:1 a5:1 g5:1 f5:1 d5:1 c5:2 g5:2 '
    c1 = 'e5:1 e5:1 e5:2 e5:1 e5:1 e5:2 e5:1 g5:1 c5:1.5 d5:.5 e5:4 f5:1 f5:1 f5:1.5 f5:.5 f5:1 e5:1 e5:1 e5:.5 e5:.5 '; ch = c1 + 'e5:1 d5:1 d5:1 e5:1 d5:2 g5:2 ' + c1 + 'g5:1 g5:1 f5:1 d5:1 c5:4 '
    s.tune(marimba, v1 + v2, 0, 0.6, 0.1); s.tune(glock, ch, 64, 0.5, 0.15, 0.4); s.tune(flute, ch, 64, 0.34, -0.2, 0.35); s.tune(pizz, ch, 64, 0.3, -0.3, 0.2, -1)
    for b in range(128): s.put(sleigh(), b, 0.55, 0.35, 0.2); s.put(sleigh(), b + 0.5, 0.3, 0.35, 0.2); (b % 2 == 0) and s.put(kick(), b, 0.4); (b % 2 and b >= 64) and s.put(snare(), b, 0.16, 0, 0.2); (b % 16 == 0) and s.put(tri(), b, 0.6, 0.4, 0.5)
    return s.done()

CC0 = {'pop': 'pops/pop-small-in', 'pop2': 'pops/pop-medium-bubble', 'bub': 'pops/pop-small-bubble', 'popbig': 'pops/pop-large-bubble', 'tap': 'interface/click-tap-soft', 'toggle': 'interface/click-toggle-soft', 'sparkle': 'shimmers/shimmer-short-sparkle', 'magic': 'shimmers/shimmer-medium-sparkle', 'heal': 'shimmers/shimmer-long-soft', 'star': 'shimmers/shimmer-long-bright', 'coin': 'money/money-coin-drop', 'coins': 'money/money-coins-pour', 'buy': 'money/money-register',
  'whoosh': 'whooshes/whoosh-fast-soft', 'whoosh2': 'whooshes/whoosh-medium-medium', 'swish': 'swishes-and-zips/swish-soft', 'win': 'notifications/notification-success-fanfare', 'ok': 'notifications/notification-success-sparkle', 'good': 'notifications/notification-success-chime', 'level': 'logo-stings/sting-playful-long', 'open': 'logo-stings/sting-airy-long', 'party': 'celebration/celebration-popper', 'applause': 'celebration/celebration-applause-small', 'fireworks': 'celebration/celebration-fireworks', 'cloth': 'foley/foley-fabric-slide', 'zip': 'everyday-props/props-zip', 'bell': 'everyday-props/props-shop-bell', 'page': 'everyday-props/props-page-turn', 'box': 'everyday-props/props-box-open', 'splash': 'everyday-props/props-splash', 'drip': 'everyday-props/props-drip', 'plate': 'foley/foley-glass-touch', 'cup': 'foley/foley-plastic-slide', 'thud': 'impacts/impact-light-soft', 'boom': 'impacts/impact-medium-firm', 'bigboom': 'cinematic-hits/cinematic-drum-big', 'thunder': 'cinematic-hits/cinematic-thunder-big', 'power': 'transform', 'charge': 'risers-and-fallers/riser-1s-soft', 'rise2': 'risers-and-fallers/riser-2s-soft', 'spring': 'bounce-spin-zoom/move-bounce', 'boing': 'bounce-spin-zoom/move-spring', 'oops': 'notifications/notification-failure-wobble', 'tick': 'tones/tone-step-1', 'go': 'tones/tone-ding-high', 'shield': 'appear-and-vanish/appear-materialise', 'poof': 'appear-and-vanish/appear-poof', 'grow': 'shape-changes/transform-inflate', 'n1': 'tones/tone-step-1', 'n2': 'tones/tone-step-2', 'n3': 'tones/tone-step-3', 'n4': 'tones/tone-step-4', 'n5': 'tones/tone-step-5'}
CC0['power'] = 'shape-changes/transform-grow'
def main():
    src = sys.argv[1]; only = set(sys.argv[2:]); ok = lambda n: not only or n in only
    for n, p in CC0.items():
        if not ok(n): continue
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{src}/{p}.flac', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-t', '4.5', '-'], capture_output=True, check=True).stdout; x = np.frombuffer(raw, '<f4').copy(); i = np.argmax(np.abs(x) > np.abs(x).max() * 0.01); write(n, x[max(0, i - 40):], 80, 0.85)
    for n, f in SY.items():
        if ok(n): write(n, f(), 80 if n.startswith('l_') else 72, 0.8)
    for n, f in MU.items():
        if ok(n): write(n, f(), 80, 0.85)
main()
