# Why Castle Guards Watched Bowls of Water

Source for a 67 s vertical cartoon short (1080x1920, 30 fps): 2D characters drawn on canvas in an inked
three.js world, word-timed captions, a synthetic voiceover and synthesized sound effects. No music.

The story is a dramatisation. Two parts of it are documented: defenders watching bowls of water for ripples
from enemy mining (PBS Nova), and Marseille's defenders filling a basin with water to meet the enemy's
mines (Vitruvius, *De architectura* 10.16).

## Rebuild

Needs Node 22, Python 3.10+, ffmpeg and Playwright with Chromium. Run everything from this folder.

```bash
# 1. browser libraries
(cd web && npm i three@0.170 @fontsource/archivo-black && mkdir -p three/utils \
  && cp node_modules/three/build/three.module.min.js three/ \
  && cp node_modules/three/examples/jsm/utils/BufferGeometryUtils.js three/utils/ \
  && cp node_modules/@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff2 font.woff2)
# 2. voice and word timing (put kokoro.onnx and voices.bin from the kokoro-onnx v1.0 release in tts/)
pip install faster-whisper kokoro-onnx soundfile scipy
python tts.py am_fenrir 1.18 && python align.py && cp work/words.json web/
# 3. frames, in three workers
for o in 0 1 2; do RESUME=1 node render.mjs frames $o-2018 3 & done; wait
# 4. sound, encode, checks
python audio.py && bash finish.sh out.mp4 && bash qa.sh out.mp4
```

To use your own voice, replace `work/am_fenrir.wav` and update `work/am_fenrir.json` (sentence start and end
times), then run `align.py`. The shot table in `web/main.js` is keyed by frame, so move the shot
boundaries to match the new timing.

| File | What it holds |
|---|---|
| `script.json` | narration and the pause after each sentence |
| `web/chars.js` | cast, outfits, faces, props |
| `web/world.js` | castle, enemy camp, tunnel, cutaway, textures |
| `web/main.js` | the 30 shots, acting, captions |
| `web/engine.js` | renderer, ink outlines, depth of field, grade |
| `audio.py` | sound effects and mix (effects 6 dB under the voice) |
