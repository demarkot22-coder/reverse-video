"""Voice + effects. The voice is not edited. Effects sit slightly under 50 % of the voice level (-7 dB, gated RMS),
their peaks are held under 0.7 x the voice peak, then one linear gain and a peak limiter go on the whole mix.
usage: python mix.py voice.mp3 work/sfx.npy work/mix.wav [target LUFS]"""
import sys, subprocess, json, re, numpy as np, wave
from scipy.ndimage import maximum_filter1d, uniform_filter1d
SR = 48000; voice, sfx, out = sys.argv[1:4]; TGT = float(sys.argv[4]) if len(sys.argv) > 4 else -14.0
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", voice, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
v = np.frombuffer(raw, np.float32).astype(float); v = np.stack([v, v], 1); x = np.load(sfx).astype(float); n = len(v); x = x[:n] if len(x) >= n else np.pad(x, ((0, n - len(x)), (0, 0)))
def grms(y, gate=-40):
    w = int(.05 * SR); m = y.mean(1) if y.ndim > 1 else y; e = np.array([np.mean(m[i:i + w] ** 2) for i in range(0, len(m) - w, w)]); k = e > e.max() * 10 ** (gate / 10); return np.sqrt(e[k].mean())
def limit(y, c, look=.004, rel=.06, B=24):
    """look-ahead peak limiter; the gain curve is worked out per 0.5 ms block, then smoothed"""
    a = np.abs(y).max(1); n_ = len(a); P = np.pad(a, (0, -n_ % B)).reshape(-1, B).max(1); L = max(1, int(look * SR / B)); pk = maximum_filter1d(P, 2 * L + 1); t = np.minimum(1, c / np.maximum(pk, 1e-9)); r = 1 - np.exp(-B / (rel * SR)); s = np.empty_like(t); q = 1.0
    for i, z in enumerate(t): q = z if z < q else q + (z - q) * r; s[i] = q
    s = np.minimum(uniform_filter1d(s, L), t if L == 1 else 1); g = np.interp(np.arange(n_), np.arange(len(s)) * B + B / 2, s); return np.clip(y * g[:, None], -c, c)
vr, vp = grms(v), np.abs(v).max(); cap = .7 * vp; g = 1.0
R_ = 10 ** (-7 / 20)
for _ in range(6): y = limit(x * g, cap); g *= vr * R_ / grms(y)
y = limit(x * g, cap); r = grms(y) / vr
if r > .5: y *= .5 / r  # never above half the voice
m = v + y
def lufs(y):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "ebur128=peak=true", "-f", "null", "-"], input=y.astype(np.float32).tobytes(), capture_output=True).stderr.decode(); return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", p)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", p)[-1])
G = 1.0
for _ in range(7): f = limit(m * G, 10 ** (-1.35 / 20)); l, tp = lufs(f); G *= 10 ** ((TGT - l) / 20)
f = limit(m * G, 10 ** (-1.35 / 20)); l, tp = lufs(f)
with wave.open(out, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(f, -1, 1) * 32767).round().astype("<i2").tobytes())
d = lambda a: 20 * np.log10(a); rep = dict(voice_gated_rms_db=round(d(vr), 2), sfx_gated_rms_db=round(d(grms(y)), 2), sfx_vs_voice_db=round(d(grms(y) / vr), 2), sfx_peak_vs_voice_peak=round(float(np.abs(y).max() / vp), 3), linear_gain_db=round(d(G), 2), lufs=l, true_peak_db=tp, seconds=round(n / SR, 3), music="none")
rep = {k: (float(q) if not isinstance(q, str) else q) for k, q in rep.items()}; json.dump(rep, open(out.replace(".wav", ".json"), "w"), indent=1); print(rep)
