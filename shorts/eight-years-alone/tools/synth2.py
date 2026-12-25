"""Denser physical models for the impacts, creaks and animals. Same conventions as synth.py; k = dict of settings."""
import numpy as np
from synth import SR, rs, T, noise, filt, norm, bell, fade, chirp, room, sweep_bp
from scipy.signal import fftconvolve, lfilter
def plate(f0, d, seed, n=34, a=22., b=.055, tilt=.8, click=.5, lo=900, spread=1.55, wob=0.):
    """struck body: many inharmonic modes whose damping grows with frequency (wood: big b; stone: bigger a; metal: small both)"""
    r = rs(seed); t = T(d); y = np.zeros(len(t)); f = f0
    for i in range(n):
        g = a + b * f; amp = (f0 / f) ** tilt * r.uniform(.4, 1.); y += amp * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) * np.exp(-t * g); f *= 1 + (spread - 1) * r.uniform(.25, 1.) / (1 + i * .22)
        if f > 9000: break
    c = filt(noise(d, seed + 1), lo, 9000, 1) * np.exp(-t * 330) * click * 2.2; return y / (np.max(np.abs(y)) + 1e-9) + c
def knock(k, seed=1): return norm(np.tanh(1.3 * (plate(k.get("f", 190), .28, seed, a=k.get("a", 34), b=k.get("b", .05), tilt=k.get("t", .7), click=k.get("c", .5), spread=k.get("s", 1.5)) + k.get("lo", .5) * np.sin(2 * np.pi * k.get("f", 190) * .55 * T(.28)) * np.exp(-T(.28) * 30))))
def slam(k, seed=2):
    x = plate(k.get("f", 85), .55, seed, n=44, a=k.get("a", 16), b=k.get("b", .045), tilt=k.get("t", .55), click=.8, spread=1.42); t = T(.55); x = x + k.get("n", .9) * filt(noise(.55, seed + 3), 60, 1400) * np.exp(-t * 24) + .9 * np.sin(2 * np.pi * np.cumsum(95 * np.exp(-t * 12) + 42) / SR) * np.exp(-t * 14); l = np.zeros(len(t)); q = int(.035 * SR); c = plate(1500, .06, seed + 5, a=60, b=.03); l[q:q + len(c)] = c[:len(l) - q] * .35; return norm(room(np.tanh((x + l) * 1.2), k.get("rd", .45), k.get("w", .5), seed + 9, 3800))
def stonehit(k, seed=3):
    x = plate(k.get("f", 120), .5, seed, n=40, a=k.get("a", 55), b=k.get("b", .03), tilt=k.get("t", .5), click=1., spread=1.45); t = T(.5); x = x + 1.1 * filt(noise(.5, seed + 1), 70, 900) * np.exp(-t * 30) + 1.0 * np.sin(2 * np.pi * np.cumsum(80 * np.exp(-t * 9) + 40) / SR) * np.exp(-t * 11); r = rs(seed + 2); y = np.zeros(int(.9 * SR)); y[:len(x)] += x
    for _ in range(int(k.get("deb", 16))): p = int(r.uniform(.05, .6) * SR); c = plate(r.uniform(500, 1900), .05, int(p), n=10, a=90, b=.06, click=.8) * r.uniform(.03, .22); y[p:p + len(c)] += c
    return norm(room(np.tanh(y), .35, k.get("w", .3), seed, 4200))
def chisel2(k, seed=4): m = plate(k.get("f", 1900), .3, seed, n=16, a=k.get("a", 14), b=k.get("b", .006), tilt=.35, click=.8, spread=1.5); t = T(.3); s = filt(noise(.3, seed + 1), 900, 7000) * np.exp(-t * 55) * k.get("g", .8); w = plate(260, .3, seed + 2, a=60, b=.05); return norm(m * k.get("m", .55) + s + w * .7)
def crackopen(k, seed=5):
    y = np.zeros(int(.45 * SR)); r = rs(seed)
    for i in range(int(k.get("n", 9))): p = int(min(.33, (i ** 1.4) * k.get("sp", .006) + r.uniform(0, .004)) * SR); c = plate(r.uniform(k.get("f", 500), k.get("f", 500) * 3.2), .09, seed + i, n=14, a=70, b=.05, click=1.4, tilt=.3) * (.9 ** i) * r.uniform(.5, 1); y[p:p + len(c)] += c[:len(y) - p]
    t = T(.45); y += np.sin(2 * np.pi * np.cumsum(170 * np.exp(-t * 18) + 60) / SR) * np.exp(-t * 26) * k.get("lo", .8); return norm(np.tanh(y * 1.4))
def egg(k, seed=6):
    y = np.zeros(int(.4 * SR)); r = rs(seed)
    for i in range(int(k.get("n", 12))): p = int(r.uniform(0, .26) * SR); c = plate(r.uniform(k.get("f", 1800), 5200), .03, seed + i, n=8, a=180, b=.05, click=1.8, tilt=.2) * r.uniform(.25, 1); y[p:p + len(c)] += c
    return norm(y)
def planks(k, seed=7):
    d = k.get("d", .7); y = np.zeros(int((d + .4) * SR)); r = rs(seed)
    for i in range(int(k.get("n", 11))): p = int(d * r.uniform(0, 1) ** 1.3 * SR); c = plate(k.get("f", 210) * r.uniform(.6, 1.9), .25, seed + i, a=k.get("a", 30), b=.05, click=.7, tilt=.55) * r.uniform(.3, 1); y[p:p + len(c)] += c
    return norm(room(np.tanh(y), .3, .3, seed))
def creak2(k, seed=8):
    d = k.get("d", .6); t = T(d); r = rs(seed); u = t / d; f = k.get("f0", 110) * (k.get("f1", 260) / k.get("f0", 110)) ** (.5 - .5 * np.cos(np.pi * u)) * (1 + .06 * np.sin(2 * np.pi * 7 * t) + .03 * np.interp(t, np.linspace(0, d, 60), r.standard_normal(60))); ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1; im = np.diff(np.floor(ph), prepend=0) * (1 + .5 * r.standard_normal(len(t))); x = im * 6 + saw * .25 + r.standard_normal(len(t)) * .02; y = np.zeros(len(t))
    for fr, q, a in [(k.get("r1", 700), 11, 1.), (1500, 14, .9), (2400, 16, .8), (3700, 18, .5)]: w = 2 * np.pi * fr / SR; g = np.exp(-w / (2 * q)); y += a * lfilter([1 - g], [1, -2 * g * np.cos(w), g * g], x)
    am = .25 + .75 * np.clip(np.interp(t, np.linspace(0, d, max(4, int(d * k.get("st", 16)))), r.uniform(0, 1, max(4, int(d * k.get("st", 16))))), 0, 1); return fade(norm(y * am * bell(len(t), .5)), .01, .05)
def bleat2(k, seed=9):
    d = k.get("d", .8); t = T(d); u = t / d; r = rs(seed); rt = k.get("rate", 11); tr = np.sin(2 * np.pi * rt * t); f = k.get("f0", 420) * (1.10 - .22 * u) * (1 + k.get("fm", .05) * tr + .008 * np.interp(t, np.linspace(0, d, 90), r.standard_normal(90))); ph = np.cumsum(f) / SR % 1; gl = np.where(ph < .42, .5 * (1 - np.cos(np.pi * ph / .42)), np.where(ph < .58, np.cos(np.pi * .5 * (ph - .42) / .16), 0)); src = np.diff(gl, prepend=0) * 60 + .22 * r.standard_normal(len(t)) * gl; y = np.zeros(len(t))
    for fr, bw, a in [(k.get("F1", 850), 130, 1.), (k.get("F2", 1650), 170, .9), (2750, 260, .55), (3900, 380, .3)]: w = 2 * np.pi * fr / SR; g = np.exp(-np.pi * bw / SR); y += a * lfilter([1 - g], [1, -2 * g * np.cos(w), g * g], src)
    e = np.minimum(1, t / .05) * np.minimum(1, (d - t) / .14); return norm(y * (1 - k.get("am", .55) * (.5 - .5 * tr)) * e)
def sandstep(k, seed=10):
    d = .24; t = T(d); r = rs(seed); y = np.zeros(int(d * SR) + 3000)
    for _ in range(int(k.get("n", 120))): p = int(np.clip(r.normal(.07, k.get("w", .035)), 0, d - .02) * SR); m = r.integers(60, 420); y[p:p + m] += filt(r.standard_normal(m + 60), k.get("lo", 900), 8000, 1)[60:] * np.hanning(m) * r.uniform(.2, 1)
    b = filt(noise(d, seed + 1), 70, 420) * np.exp(-((t - .045) / .03) ** 2) * k.get("b", 1.2); return norm(y[:len(t)] + b)
def sandfall(k, seed=11): d = .7; t = T(d); th = np.sin(2 * np.pi * np.cumsum(k.get("f", 92) * np.exp(-t * 12) + 38) / SR) * np.exp(-t * k.get("dk", 13)); n_ = filt(noise(d, seed), 60, 700) * np.exp(-t * 28) * 1.2; s = filt(noise(d, seed + 2), 600, k.get("hi", 5000), 1) * np.minimum(1, t / .02) * np.exp(-t * k.get("sd", 11)) * k.get("s", .5); return norm(np.tanh((th * 1.3 + n_ + s) * 1.3))
def chalk(k, seed=12):
    d = k.get("d", .45); t = T(d); r = rs(seed); st = k.get("st", 5); y = np.zeros(len(t))
    for i in range(max(1, int(d * st))): p, m = int(i / st * SR), int(.75 / st * SR); m = min(m, len(t) - p); u = np.linspace(0, 1, m); g = filt(r.standard_normal(m + 200), k.get("lo", 1500), k.get("hi", 5200), 2)[200:] * (.6 + .4 * np.abs(np.interp(u, np.linspace(0, 1, 30), r.standard_normal(30)))) * np.sin(np.pi * u) ** .5; y[p:p + m] += g; c = plate(900, .03, seed + i, n=8, a=150, b=.05, click=1.)[:len(y) - p]; y[p:p + len(c)] += c * .5
    return fade(norm(y), .003, .03)
def ref(k, seed=13): d = k.get("d", .3); t = T(d); f = k.get("f", 2450); am = 1 - k.get("am", .6) * (.5 + .5 * np.sin(2 * np.pi * k.get("tr", 33) * t)); p = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * k.get("tr", 33) * t + 1))) / SR; return norm((np.sin(p) + .5 * np.sin(p * 1.09) + .25 * np.sin(2 * p) + k.get("n", .35) * filt(noise(d, seed), 1700, 6000)) * am * np.minimum(1, t / .012) * np.minimum(1, (d - t) / .03))
def thunder2(k, seed=14):
    d = k.get("d", 3.2); t = T(d); r = rs(seed); y = filt(noise(d, seed), 25, k.get("hi", 140), 2) * 3.4; e = np.exp(-t * k.get("dk", 1.0)) * .55
    for _ in range(int(k.get("n", 16))): p = d * .75 * r.uniform(0, 1) ** 1.6; e += r.uniform(.3, 1.1) * np.where(t > p, np.minimum(1, (t - p) / .03) * np.exp(-np.maximum(0, t - p) * r.uniform(2.5, 6)), 0) * np.exp(-p * .7)
    c = np.zeros(len(t))
    for q in range(int(k.get("cr", 7))): p = int(r.uniform(0, .16) * SR); m = int(.12 * SR); c[p:p + m] += filt(noise(.12, seed + q + 20), 300, 6500, 1)[:m] * np.exp(-T(.12)[:m] * 46) * r.uniform(.4, 1.1)
    mid = filt(noise(d, seed + 2), 120, 700, 1) * e * k.get("mid", .5); return norm(np.tanh(room(y * e + c * k.get("c", 1.) + mid, .9, .35, seed, 1500)[:len(t)] * 1.3) * np.minimum(1, (d - t) / .4))
def pour2(k, seed=15):
    d = k.get("d", .7); t = T(d); u = t / d; r = rs(seed); x = filt(noise(d, seed), 500, 7000, 1) * .22; f = k.get("f0", 420) * (k.get("rise", 2.) ** u); w = 2 * np.pi * f / SR; res = sweep_bp(noise(d, seed + 1), lambda q: k.get("f0", 420) * k.get("rise", 2.) ** q, 3.2) * 1.4; y = np.zeros(len(t) + 9000)
    for _ in range(int(d * k.get("bub", 60))): p = r.integers(0, len(t)); m = r.uniform(.008, .03); fb = r.uniform(500, 2300); c = np.sin(2 * np.pi * np.cumsum(np.linspace(fb, fb * 1.35, int(m * SR))) / SR) * np.exp(-T(m) * 130)[:int(m * SR)]; y[p:p + len(c)] += c * r.uniform(.1, .7)
    return fade(norm(x + res + y[:len(t)] * k.get("b", .8)), .03, .08)
def slurp2(k, seed=16):
    d = k.get("d", .55); t = T(d); u = t / d; r = rs(seed); rt = k.get("rt", 28) + 14 * u; fl = np.clip(np.sin(2 * np.pi * np.cumsum(rt * (1 + .2 * np.interp(t, np.linspace(0, d, 40), r.standard_normal(40)))) / SR), -.3, 1) + .3; x = sweep_bp(noise(d, seed), lambda q: k.get("f0", 900) * 2.4 ** q, 1.3) + .6 * sweep_bp(noise(d, seed + 1), lambda q: 2600 * 1.5 ** q, 1.6); return fade(norm(x * fl * bell(len(t), .5)), .02, .05)

# ---- toneless versions: no pitch sweeps (kick drum), no tuned bars (log drum), no whistling bands
def body(d, seed, lo=38, hi=150, dk=16, n=3, sp=.012):
    """low-frequency mass without a pitch: a few overlapping filtered-noise lumps"""
    t = T(d); r = rs(seed); y = np.zeros(len(t))
    for i in range(n): p = 0 if i == 0 else r.uniform(.2, 1) * sp * i; u = np.maximum(0, t - p); y += filt(noise(d, seed + 31 * i), lo * r.uniform(.8, 1.25), hi * r.uniform(.8, 1.3), 2) * np.where(t >= p, np.minimum(1, u / .003) * np.exp(-u * dk * r.uniform(.8, 1.3)), 0) * r.uniform(.6, 1)
    return y / (np.max(np.abs(y)) + 1e-9)
def grit(d, seed, lo, hi, dk, a=.002): t = T(d); return norm(filt(noise(d, seed), lo, hi, 1) * np.minimum(1, t / a) * np.exp(-t * dk))
def thud3(size=1., seed=31): d = .20 + .28 * size; return norm(np.tanh(1.5 * (body(d, seed, 40, 170 - 40 * size, 17 - 6 * size) + .42 * grit(d, seed + 5, 150, 1100, 42) + .10 * grit(d, seed + 6, 1200, 5000, 70))))
def sand3(size=1., seed=33): d = .32 + .34 * size; return norm(np.tanh(1.4 * (body(d, seed, 40, 150, 14 - 4 * size) * (.55 + .45 * size) + .40 * grit(d, seed + 5, 120, 900, 34) + .34 * grit(d, seed + 6, 500, 5200, 13 - 3 * size, .012) + .16 * grit(d, seed + 7, 2500, 9000, 9, .03))))
def punch3(seed=47):
    d = .34; y = 1.0 * grit(d, seed, 260, 2600, 50) + .8 * np.roll(grit(d, seed + 1, 400, 4200, 70), int(.011 * SR)) + .9 * body(d, seed + 2, 60, 260, 24) + .25 * grit(d, seed + 3, 2500, 9000, 90); return norm(np.tanh(y * 1.5))
def wood3(f=210, d=.2, seed=35, hard=1.):
    r = rs(seed); f = f * r.uniform(.82, 1.22); a = plate(f, .26, seed, n=46, a=62, b=.075, tilt=.35, click=.9, spread=1.33); b_ = np.roll(plate(f * r.uniform(1.25, 1.6), .26, seed + 77, n=40, a=80, b=.08, tilt=.3, click=.8, spread=1.31), int(r.uniform(.003, .009) * SR)); x = a + .7 * b_ + .75 * grit(.26, seed + 3, 180, 2600, 62) + .45 * body(.26, seed + 4, 70, 260, 34); return norm(np.tanh(x * 1.1))
def stone3(size=1., seed=53):
    r = rs(seed); d = .75; y = np.zeros(int(d * SR)); 
    def put(p, x, g): i = int(p * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * g
    put(0, body(.4, seed, 36, 150, 15), 1.0); put(0, grit(.4, seed + 1, 160, 2200, 36), .8); put(.012, grit(.3, seed + 2, 700, 6000, 60), .45); put(r.uniform(.02, .035), grit(.25, seed + 3, 200, 1500, 45), .5)
    for i in range(int(14 + 10 * size)): put(r.uniform(.04, .55), grit(.05, seed + 10 + i, r.uniform(500, 1600), r.uniform(3000, 8000), 130), r.uniform(.04, .26))
    return norm(np.tanh(y * 1.2))
def slam3(k, seed=2):
    t = T(.6); f = k.get("f", 150); x = plate(f, .6, seed, n=60, a=34, b=.05, tilt=.4, click=1., spread=1.27) * .7 + body(.6, seed + 1, 45, 190, 13) * 1.0 + .8 * grit(.6, seed + 2, 150, 1800, 26); q_ = int(.03 * SR); l = np.zeros(len(t)); c = grit(.08, seed + 4, 900, 6000, 90); l[q_:q_ + len(c)] = c * .35; return norm(room(np.tanh((x + l) * 1.2), .35, .45, seed + 9, 3600))
def boom3(d=1.1, seed=105): t = T(d); return norm(np.tanh(1.3 * (body(d, seed, 28, 90, 4.2, 4, .05) + .22 * grit(d, seed + 3, 90, 420, 9, .02))))
def wind3(d, seed=7, lo=260, hi=760, gust=.23):
    t = T(d); r = rs(seed); y = np.zeros(len(t))
    for i, (a, b_, g) in enumerate([(90, 420, .8), (300, 1100, 1.), (900, 3200, .42)]): k = max(4, int(d * (1.2 + gust * 4) * (1 + .3 * i))); e = np.interp(t, np.linspace(0, d, k), r.uniform(.25, 1, k)); y += filt(noise(d, seed + i * 11), a * (lo / 260), b_ * (hi / 760), 1) * uniform(e, int(.12 * SR)) * g
    return norm(y)
def uniform(x, n): c = np.cumsum(np.concatenate([[0.], np.pad(x, (n // 2, n - n // 2), mode="edge")])); return ((c[n:] - c[:-n]) / n)[:len(x)]
def boing3(d=.42, seed=101):
    t = T(d); r = rs(seed); y = np.zeros(len(t))
    for i in range(9): p = int((i * .034 + .004 * r.uniform()) * SR); x = plate(420 * r.uniform(.8, 1.5), .10, seed + i, n=16, a=70, b=.03, tilt=.2, click=.6, spread=1.4) * (.80 ** i); m = min(len(x), len(y) - p); y[p:p + m] += x[:m]
    return norm(y)
