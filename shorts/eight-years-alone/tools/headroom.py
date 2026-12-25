"""How far the voice sits above the effects during every single word. usage: python headroom.py voice.mp3 work/sfx.npy work/words.json"""
import sys, json, subprocess, numpy as np
from scipy.signal import butter, sosfilt
B = butter(3, [300, 5000], 'bandpass', fs=48000, output='sos')  # the band that carries speech
v = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32); x = np.load(sys.argv[2]).mean(1)
def g(y, w=2400): e = np.array([np.mean(y[i:i + w] ** 2) for i in range(0, len(y) - w, w)]); return np.sqrt(e[e > e.max() * 1e-4].mean())
x = sosfilt(B, x * g(v) * 10 ** (-7 / 20) / g(x)); v = sosfilt(B, v); r = sorted((20 * np.log10(np.sqrt(np.mean(v[a:b] ** 2)) / (np.sqrt(np.mean(x[a:b] ** 2)) + 1e-6)), w["w"], w["f"]) for w in json.load(open(sys.argv[3]))["words"] for a, b in [(int(w["s"] * 48000), int(w["e"] * 48000))])
print("words under 3 dB:", [(round(float(a), 1), b, c) for a, b, c in r if a < 3]); print("lowest %.1f dB, median %.1f dB" % (r[0][0], np.median([a for a, _, _ in r])))
