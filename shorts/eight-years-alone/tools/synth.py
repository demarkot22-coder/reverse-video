"""Synthesised sound effects (numpy only, no samples, no music). Every function returns a mono float array at SR."""
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
SR = 48000
def rs(seed): return np.random.default_rng(seed)
def T(d): return np.arange(int(d * SR)) / SR
def noise(d, seed=0): return rs(seed).standard_normal(int(d * SR))
def filt(x, lo=None, hi=None, order=2):
    ny = SR / 2 * .98
    if lo and hi: return sosfilt(butter(order, [max(lo, 15), min(hi, ny)], "bandpass", fs=SR, output="sos"), x)
    if lo: return sosfilt(butter(order, max(lo, 15), "highpass", fs=SR, output="sos"), x)
    return sosfilt(butter(order, min(hi, ny), "lowpass", fs=SR, output="sos"), x)
def norm(x, p=1.0): return x * (p / (np.max(np.abs(x)) + 1e-9))
def ad(n, a, d, c=4.0):
    t = np.arange(n) / SR; e = np.minimum(1, t / max(a, 1e-4)); return e * np.exp(-np.maximum(0, t - a) * c / max(d, 1e-4))
def bell(n, k=2.0, pk=.5):
    u = np.linspace(0, 1, n); w = np.where(u < pk, u / pk, (1 - u) / (1 - pk)); return np.sin(np.pi / 2 * np.clip(w, 0, 1)) ** k
def fade(x, a=.004, b=.02):
    x = x.copy(); i, j = int(a * SR), int(b * SR); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j); return x
def sweep_bp(x, cen, q=1.2, hop=512):
    """time-varying band-pass by overlap-add in the frequency domain; cen: fn(u) -> Hz"""
    n = 2048; w = np.hanning(n); out = np.zeros(len(x) + n); f = np.fft.rfftfreq(n, 1 / SR); xp = np.concatenate([x, np.zeros(n)])
    for i in range(0, len(x), hop):
        c = cen(i / len(x)); g = np.exp(-((np.log2((f + 1) / c)) ** 2) * q ** 2 * 1.4); out[i:i + n] += np.fft.irfft(np.fft.rfft(xp[i:i + n] * w) * g) * w
    return out[:len(x)]
def modes(fr, dec, amp, d, seed=1, det=.004):
    t = T(d); r = rs(seed); y = np.zeros(len(t))
    for f, k, a in zip(fr, dec, amp): y += a * np.sin(2 * np.pi * f * (1 + r.normal() * det) * t + r.uniform(0, 6.28)) * np.exp(-t / k)
    return y
def chirp(f0, f1, d, c=1.0): t = T(d); u = (t / d) ** c; f = f0 * (f1 / f0) ** u; return np.sin(2 * np.pi * np.cumsum(f) / SR)
def room(x, d=.35, wet=.18, seed=9, hi=5000):
    ir = filt(noise(d, seed), 200, hi) * np.exp(-T(d) * 7 / d); ir /= np.sqrt(np.sum(ir ** 2)) + 1e-9; y = fftconvolve(x, ir)[:len(x) + int(d * SR)]; o = np.zeros(len(y)); o[:len(x)] = x; return o + wet * y

# ---- water and weather
def surf(d, seed=3, rate=5.2):
    x = filt(noise(d, seed), 90, 1400, 1) * .55; h = filt(noise(d, seed + 1), 1200, 7500, 1) * .5; t = T(d); e = np.zeros(len(t)); r = rs(seed + 2); p = -1.5
    while p < d:
        k = r.uniform(.6, 1.0); u = t - p; e += k * np.where(u > 0, np.minimum(1, u / 1.1) * np.exp(-np.maximum(0, u - 1.1) / 1.25), 0); p += r.uniform(.75, 1.2) * rate
    return norm(x * (.35 + .65 * e) + h * e ** 1.6 * .8)
def crash(d=2.0, seed=5):
    n = int(d * SR); x = sweep_bp(noise(d, seed), lambda u: 500 + 3000 * np.exp(-((u - .16) / .16) ** 2) + 400 * (1 - u), .55); lo = filt(noise(d, seed + 1), 35, 160) * 2.4; e = np.minimum(1, T(d) / .10) * np.exp(-np.maximum(0, T(d) - .10) * 2.5); return norm((x * 1.0 + lo * .7) * e)
def wind(d, seed=7, lo=260, hi=760, gust=.23):
    t = T(d); r = rs(seed); ph = r.uniform(0, 6.28); c = lambda u: lo * (hi / lo) ** (.5 + .5 * np.sin(2 * np.pi * gust * u * d + ph)); a = sweep_bp(noise(d, seed), c, 2.6); b = sweep_bp(noise(d, seed + 1), lambda u: c(u) * 2.1, 3.0); g = .45 + .55 * (.5 + .5 * np.sin(2 * np.pi * gust * t + ph)) ** 1.5; return norm((a + .35 * b) * g + filt(noise(d, seed + 2), 40, 180) * .10)
def rain(d, seed=11):
    x = filt(noise(d, seed), 900, 9000, 1) * .45; r = rs(seed + 1); y = np.zeros(int(d * SR) + 4000)
    for _ in range(int(d * 90)):
        i = r.integers(0, int(d * SR)); m = r.integers(120, 500); y[i:i + m] += np.sin(2 * np.pi * r.uniform(1500, 5200) * np.arange(m) / SR) * np.exp(-np.arange(m) / (m / 5)) * r.uniform(.2, .9)
    return norm(x * .5 + y[:len(x)] * .35)
def thunder(d=3.0, seed=13):
    t = T(d); r = rs(seed); crack = filt(noise(d, seed), 700, 7000) * np.exp(-t * 26) * 1.2; g = np.zeros(len(t))
    for _ in range(12): p = r.uniform(0, d * .7) ** 1.15; g += r.uniform(.3, 1) * np.where(t > p, np.minimum(1, (t - p) / .05) * np.exp(-(t - p) * 3.2), 0)
    return norm(crack + filt(noise(d, seed + 1), 28, 170, 3) * (g + np.exp(-t * 2.2)) * 3.6 + filt(noise(d, seed + 2), 150, 600) * g * .35)
def splash(size=1.0, seed=17):
    d = .55 + .75 * size; t = T(d); x = sweep_bp(noise(d, seed), lambda u: (3200 - 900 * size) * (1 - .62 * u) + 300, .7) * np.minimum(1, t / .012) * np.exp(-t * (6.5 - 2.6 * size)); lo = filt(noise(d, seed + 1), 60, 320) * np.exp(-t * 12) * (.5 + size); y = np.zeros(len(t) + 8000); r = rs(seed + 2)
    for _ in range(int(16 + 22 * size)): i = int(r.uniform(.04, d * .85) * SR); m = r.uniform(.02, .06); c = chirp(r.uniform(350, 900), r.uniform(900, 2400), m, .8) * np.hanning(int(m * SR)); y[i:i + len(c)] += c * r.uniform(.05, .28)
    return norm(x + lo * .7 + y[:len(t)])
def plop(seed=19, f=420): c = chirp(f, f * 2.9, .075, 1.7) * ad(int(.075 * SR), .004, .07, 2.2); y = np.zeros(int(.22 * SR)); y[:len(c)] += c; e = filt(noise(.22, seed), 800, 5000) * np.exp(-T(.22) * 42) * .16; return norm(y + e)
def drip(seed=0, f=1100): c = chirp(f, f * 1.9, .045, 1.5) * ad(int(.045 * SR), .002, .05, 2.5); return norm(np.concatenate([c, np.zeros(1200)]))
def falls(d, seed=23): return norm(filt(noise(d, seed), 120, 5200, 1) * .7 + filt(noise(d, seed + 1), 40, 260) * .8)
def pour(d=.6, seed=25):
    t = T(d); x = sweep_bp(noise(d, seed), lambda u: 900 + 1500 * u, 2.4) * .8; y = np.zeros(len(t) + 6000); r = rs(seed)
    for _ in range(int(d * 95)): i = r.integers(0, len(t)); m = r.uniform(.012, .035); u = i / len(t); c = chirp(r.uniform(500, 800) * (1 + u), r.uniform(1100, 1700) * (1 + u), m) * np.hanning(int(m * SR)); y[i:i + len(c)] += c * r.uniform(.15, .5)
    return fade(norm(x * .5 + y[:len(t)]), .02, .08)
def slurp(d=.5, seed=27):
    t = T(d); r = rs(seed); f = 34 + 16 * t / d; pulses = np.clip(np.sin(2 * np.pi * np.cumsum(f) / SR + .6 * np.sin(2 * np.pi * 7 * t)), 0, 1) ** 3; x = sweep_bp(noise(d, seed), lambda u: 700 + 1900 * u ** 1.4, 2.4); return fade(norm(x * (.22 + pulses)), .02, .04)

# ---- impacts
def thud(size=1.0, seed=31):
    d = .22 + .30 * size; t = T(d); f = (118 - 34 * size) * np.exp(-t * 9) + 40; b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (15 - 6 * size)); return norm(b + filt(noise(d, seed), 80, 900) * np.exp(-t * 38) * .55 + filt(noise(d, seed + 1), 900, 4500) * np.exp(-t * 60) * .12)
def sand(size=1.0, seed=33): x = thud(size, seed); s = filt(noise(len(x) / SR + .2, seed + 3), 700, 6500, 1) * ad(int((len(x) / SR + .2) * SR), .006, .22 * size + .08, 3.2) * .32; s[:len(x)] += x; return norm(s)
def wood(f=210, d=.20, seed=35, hard=1.0): k = [1, 2.13, 3.37, 5.02, 7.4]; y = modes([f * q for q in k], [.060, .042, .028, .018, .010], [1, .72, .5, .34, .22], d, seed); c = filt(noise(d, seed + 1), 900, 7000) * np.exp(-T(d) * 260) * .7 * hard; return norm(y + c + np.sin(2 * np.pi * f * .5 * T(d)) * np.exp(-T(d) * 40) * .35)
def bonk(f=560, seed=37): d = .26; t = T(d); y = modes([f, f * 1.52, f * 2.42], [.075, .040, .020], [1, .45, .25], d, seed); g = np.sin(2 * np.pi * np.cumsum(f * (1 + .25 * np.exp(-t * 60))) / SR) * np.exp(-t * 17); return norm(y * .7 + g + filt(noise(d, seed), 1200, 5000) * np.exp(-t * 300) * .3)
def tink(f=2300, d=.38, seed=39): y = modes([f, f * 1.61, f * 2.43, f * 3.26, f * 4.1], [.13, .09, .06, .04, .02], [1, .62, .45, .3, .15], d, seed); return norm(y + filt(noise(d, seed), 3000, 12000) * np.exp(-T(d) * 380) * .8)
def chisel(seed=41, f=2500): x = tink(f, .22, seed) * .75; s = filt(noise(.22, seed + 1), 1200, 8000) * np.exp(-T(.22) * 46) * .5; return norm(x + s + wood(330, .22, seed) * .45)
def bell_ding(f=1180, d=1.3, seed=43): return norm(modes([f, f * 2.0, f * 2.76, f * 3.9, f * 5.4], [.55, .30, .20, .11, .06], [1, .55, .42, .25, .14], d, seed, .001) + filt(noise(d, seed), 2500, 9000) * np.exp(-T(d) * 300) * .4)
def ting(f=2960, d=.9, seed=45): return norm(modes([f, f * 1.504, f * 2.76], [.30, .22, .10], [1, .5, .3], d, seed, .0005) * np.minimum(1, T(d) / .002))
def punch(seed=47): d = .34; t = T(d); y = np.zeros(len(t)); a = filt(noise(d, seed), 300, 3400) * np.exp(-t * 48) * 1.2; b = np.sin(2 * np.pi * np.cumsum(175 * np.exp(-t * 20) + 46) / SR) * np.exp(-t * 13); return norm(np.tanh((a + b * 1.2) * 1.6))
def slam(seed=49, f=150): x = wood(f, .42, seed); return norm(room(x + thud(.8, seed)[:len(x)] * .8 if len(thud(.8, seed)) >= len(x) else x, .25, .30) )
def rattle(d=.5, seed=51, n=9, f=420):
    y = np.zeros(int((d + .3) * SR)); r = rs(seed)
    for i in range(n): p = int(r.uniform(0, d) * SR); w = wood(f * r.uniform(.7, 1.6), .14, seed + i) * r.uniform(.3, 1); y[p:p + len(w)] += w
    return norm(y)
def stone(size=1.0, seed=53): x = modes([140 / size, 262 / size, 471 / size, 830], [.07, .05, .03, .015], [1, .7, .5, .3], .4, seed); return norm(room(x + thud(size, seed)[:len(x)] * 1.0 if len(thud(size, seed)) >= len(x) else np.pad(thud(size, seed), (0, len(x) - len(thud(size, seed)))) + x, .3, .2) + 0)
def clack(seed=55, f=1250): d = .10; return norm(modes([f, f * 1.86, f * 3.0], [.018, .012, .006], [1, .6, .35], d, seed) + filt(noise(d, seed), 1500, 8000) * np.exp(-T(d) * 500) * .6 + np.sin(2 * np.pi * 210 * T(d)) * np.exp(-T(d) * 70) * .5)
def crack(seed=57): d = .30; y = np.zeros(int(d * SR)); r = rs(seed); [y.__setitem__(slice(p, p + 900), y[p:p + 900] + filt(noise(900 / SR, seed + i), 700, 9000)[:900] * np.exp(-np.arange(900) / 130) * a) for i, (p, a) in enumerate([(0, 1), (int(.012 * SR), .7), (int(.034 * SR), .5), (int(.07 * SR), .28)])]; w = wood(620, .3, seed); return norm(y + w * .8)
def eggcrack(seed=59): y = np.zeros(int(.35 * SR)); r = rs(seed); [y.__setitem__(slice(p, p + 500), y[p:p + 500] + filt(noise(500 / SR, seed + i), 2500, 11000)[:500] * np.exp(-np.arange(500) / 70) * r.uniform(.4, 1)) for i, p in enumerate((np.array([0, .03, .05, .10, .13, .19]) * SR).astype(int))]; return norm(y)
def explosion(d=3.6, seed=61):
    t = T(d); x = np.zeros(len(t)); n0 = noise(d, seed); x += sweep_bp(n0, lambda u: 90 + 2600 * np.exp(-u * 11), .55) * np.exp(-t * 1.7) * 1.5; x += filt(noise(d, seed + 1), 24, 95, 3) * np.exp(-t * 1.25) * 4.2; x += np.sin(2 * np.pi * np.cumsum(82 * np.exp(-t * 4.5) + 27) / SR) * np.exp(-t * 1.9) * 1.5; x += filt(noise(d, seed + 2), 1500, 9000) * np.exp(-t * 20) * 1.1; r = rs(seed)
    for _ in range(46): p = int(r.uniform(.25, d * .8) * SR); m = 700; x[p:p + m] += filt(noise(m / SR, int(p)), 500, 5000)[:m] * np.exp(-np.arange(m) / 90) * r.uniform(.05, .35)
    return norm(np.tanh(x * 1.7) * np.minimum(1, t / .003))

# ---- air, cloth, creaks
def whoosh(d=.4, lo=350, hi=2600, up=True, seed=63, k=2.0, pk=.6): c = (lambda u: lo * (hi / lo) ** u) if up else (lambda u: hi * (lo / hi) ** u); return norm(sweep_bp(noise(d, seed), c, 1.35) * bell(int(d * SR), k, pk))
def swish_in(d=.3, seed=64): return whoosh(d, 500, 3800, True, seed, 2.6, .85)
def zipp(d=.26, seed=65): n = int(d * SR); return norm(whoosh(d, 700, 6500, True, seed) * .8 + chirp(420, 3100, d, .8) * bell(n, 1.6, .55) * .35)
def pop(f=520, seed=67): d = .09; c = chirp(f, f * 2.6, d, .55) * ad(int(d * SR), .002, .055, 3); return norm(np.concatenate([c + filt(noise(d, seed), 1500, 8000) * np.exp(-T(d) * 420) * .35, np.zeros(800)]))
def poof(seed=69, d=.42): t = T(d); return norm(sweep_bp(noise(d, seed), lambda u: 2400 * (1 - .8 * u) + 200, .8) * np.minimum(1, t / .008) * np.exp(-t * 9.5) + np.pad(pop(330, seed) * .5, (0, max(0, len(t) - len(pop(330, seed)))))[:len(t)])
def creak(d=.6, seed=71, f0=38, f1=95):
    t = T(d); r = rs(seed); f = f0 * (f1 / f0) ** (.5 - .5 * np.cos(np.pi * t / d)) * (1 + .10 * np.sin(2 * np.pi * 5.5 * t + 1)); ph = np.cumsum(f) / SR; im = (np.diff(np.floor(ph), prepend=0) > 0).astype(float) * (1 + .4 * r.standard_normal(len(t))); y = np.zeros(len(t))
    for fr, q, a in [(410, .010, 1), (870, .007, .9), (1480, .005, .7), (2550, .003, .45)]: k = np.arange(int(.05 * SR)) / SR; y += a * fftconvolve(im, np.sin(2 * np.pi * fr * k) * np.exp(-k / q))[:len(t)]
    return fade(norm(y * bell(len(t), .5)), .01, .05)
def cloth(d=.5, seed=73, rate=11): t = T(d); return fade(norm(filt(noise(d, seed), 180, 2600, 1) * (.25 + np.abs(np.sin(2 * np.pi * rate * .5 * t + np.sin(t * 9))) ** 5)), .01, .06)
def rustle(d=.5, seed=75):
    r = rs(seed); y = np.zeros(int(d * SR) + 4000)
    for _ in range(int(d * 85)): p = r.integers(0, int(d * SR)); m = r.integers(300, 1600); y[p:p + m] += filt(noise(m / SR + .001, int(p)), 1800, 9500)[:m] * np.hanning(m) * r.uniform(.2, 1)
    return fade(norm(y[:int(d * SR)] * bell(int(d * SR), .6)), .01, .05)
def scribble(d=.35, seed=77): t = T(d); return fade(norm(filt(noise(d, seed), 2200, 6200) * (.2 + np.abs(np.sin(2 * np.pi * 9.5 * t)) ** 1.5) * (1 + .5 * np.sin(2 * np.pi * 140 * t))), .008, .03)
def step(seed=79, k=1.0): d = .13; t = T(d); return norm(filt(noise(d, seed), 160, 1500, 1) * np.exp(-t * 42) + filt(noise(d, seed + 1), 2000, 7000) * np.exp(-t * 60) * .35 * k)
def scuttle(d=.4, seed=81, rate=22):
    y = np.zeros(int((d + .05) * SR)); r = rs(seed)
    for i in range(int(d * rate)): p = int((i / rate + r.uniform(-.008, .008)) * SR); c = clack(seed + i, r.uniform(1700, 3000)) * r.uniform(.3, 1); p = max(0, p); m = min(len(c), len(y) - p); y[p:p + m] += c[:m]
    return norm(y)
def fuse(d=1.0, seed=83):
    x = filt(noise(d, seed), 3200, 12000) * .55; r = rs(seed); y = np.zeros(int(d * SR) + 600)
    for _ in range(int(d * 120)): p = r.integers(0, int(d * SR)); y[p:p + 300] += r.standard_normal(300) * np.exp(-np.arange(300) / 32) * r.uniform(.3, 1.5)
    return fade(norm(x + filt(y[:len(x)], 1200, 11000)), .02, .04)
def crackle(d=2.0, seed=85):
    r = rs(seed); y = np.zeros(int(d * SR) + 900)
    for _ in range(int(d * 15)): p = r.integers(0, int(d * SR)); m = 500; y[p:p + m] += r.standard_normal(m) * np.exp(-np.arange(m) / r.uniform(18, 90)) * r.uniform(.15, 1) ** 2
    return norm(filt(y[:int(d * SR)], 500, 8000) + filt(noise(d, seed + 1), 60, 420) * .05)
def roll(d=.4, seed=87, rate=17, f=300): t = T(d); return fade(norm(filt(noise(d, seed), 110, 900) * (.35 + .65 * np.abs(np.sin(np.pi * rate * t))) + rattle(max(.05, d - .3), seed, max(2, int(d * 12)), f)[:len(t)] * .35 if d > .35 else filt(noise(d, seed), 110, 900) * (.35 + .65 * np.abs(np.sin(np.pi * rate * t)))), .01, .04)
# ---- animals
def gull(seed=91, n=3):
    y = []; r = rs(seed)
    for i in range(n): d = r.uniform(.20, .30); t = T(d); u = t / d; f = (1250 + 520 * np.sin(np.pi * u ** .7) - 330 * u) * (1 + .012 * np.sin(2 * np.pi * 28 * t)) * r.uniform(.94, 1.05); p = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(p) + .55 * np.sin(2 * p + .5) + .34 * np.sin(3 * p) + .15 * np.sin(4 * p); y += [np.tanh(x * 1.3) * bell(len(t), .7, .3) * (1 - .15 * i), np.zeros(int(r.uniform(.05, .10) * SR))]
    return norm(room(np.concatenate(y), .5, .3, hi=3500))
def bleat(d=.8, seed=93, f0=340):
    t = T(d); u = t / d; tr = np.sin(2 * np.pi * 8.6 * t); f = f0 * (1.06 - .16 * u) * (1 + .045 * tr); p = np.cumsum(f) / SR % 1; s = (2 * p - 1) + .10 * noise(d, seed); s = s * (.55 + .45 * tr); y = sum(a * filt(s, c - w, c + w) for c, w, a in [(720, 110, 1), (1230, 140, .85), (2550, 260, .4), (3500, 400, .2)]); return norm(y * bell(len(t), .45, .22))
def peep(seed=95, n=2):
    y = []
    for i in range(n): c = np.concatenate([chirp(3100, 4500, .035), chirp(4500, 3500, .055)]); y += [c * bell(len(c), .8, .4), np.zeros(int(.06 * SR))]
    return norm(np.concatenate(y))
def crickets(d, seed=97):
    t = T(d); y = np.zeros(len(t))
    for f, rt, ph, a in [(4350, 2.3, 0, 1), (4720, 1.9, .4, .6), (3980, 2.7, .7, .45)]: g = ((t * rt + ph) % 1 < .42) * (np.sin(2 * np.pi * 27 * t) > 0); y += a * np.sin(2 * np.pi * f * t) * filt(g.astype(float), None, 260)
    return norm(y)
def whistle(d=.13, seed=99): t = T(d); w = 1 + .02 * np.sin(2 * np.pi * 42 * t); y = np.sin(2 * np.pi * np.cumsum(2350 * w) / SR) + .7 * np.sin(2 * np.pi * np.cumsum(2590 * w) / SR); return norm((y + filt(noise(d, seed), 1800, 4200) * .30) * bell(len(t), .35, .15))
def boing(d=.45, seed=101): t = T(d); f = 150 + 210 * t / d + 60 * np.sin(2 * np.pi * 17 * t) * np.exp(-t * 5); p = 2 * np.pi * np.cumsum(f) / SR; return norm((np.sin(p) + .4 * np.sin(2 * p) + .25 * np.sin(3 * p)) * np.exp(-t * 6) * np.minimum(1, t / .004))
def dizzy(d=.7, seed=103): t = T(d); y = np.zeros(len(t)); [y.__setitem__(slice(p, p + len(q)), y[p:p + len(q)] + q[:len(y) - p]) for i, p in enumerate(range(0, int((d - .15) * SR), int(.105 * SR))) for q in [norm(chirp(1700 + 350 * (i % 2), 2400 + 300 * (i % 2), .07) * bell(int(.07 * SR), .8)) * (1 - i * .09)]]; return norm(y)
def subhit(d=1.1, seed=105): t = T(d); return norm(np.sin(2 * np.pi * np.cumsum(64 * np.exp(-t * 3) + 34) / SR) * np.exp(-t * 3.4) + filt(noise(d, seed), 30, 220) * np.exp(-t * 7) * .8)
def glub(seed=107): y = np.zeros(int(.6 * SR)); r = rs(seed); [y.__setitem__(slice(int(p * SR), int(p * SR) + len(c)), y[int(p * SR):int(p * SR) + len(c)] + c) for p, f in [(0, 190), (.12, 230), (.22, 170), (.34, 260)] for c in [chirp(f, f * 2.0, .10, 1.4) * bell(int(.10 * SR), .7)]]; return norm(y)
