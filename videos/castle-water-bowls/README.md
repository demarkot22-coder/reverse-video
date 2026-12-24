# Why Castle Guards Watched Bowls of Water

Source for an 85 s vertical cartoon short (1080x1920, 30 fps): 2D characters drawn on canvas in an inked
three.js world, word-timed captions, a recorded voiceover and synthesized sound effects. No music.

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
pip install faster-whisper soundfile scipy
# 2. the voiceover: any recording of script.json, word for word
ffmpeg -i voiceover.mp3 -ac 1 -ar 48000 -c:a pcm_f32le work/voice.wav
ffmpeg -i voiceover.mp3 -ac 1 -ar 16000 work/voice16.wav
python transcribe.py && python retime.py work/heard.json work/voice.wav work/words_v1.json 2019
# 3. frames, in three workers (2557 = last frame; retime.py prints the frame count)
for o in 0 1 2; do RESUME=1 node render.mjs frames $o-2557 3 & done; wait
# 4. sound, encode, checks
python audio.py && bash finish.sh out.mp4 && bash qa.sh out.mp4
```

The shots in `web/main.js` are written in "story frames" (0-2019, timed to the first synthetic read in
`work/words_v1.json`). `retime.py` maps them onto a new recording with a smooth speed curve, so the action
stays on its words while idle motion, camera drift and captions run in real time. The recording itself is
never edited. `tts.py` and `align.py` made that first read and are only needed to start from scratch.

| File | What it holds |
|---|---|
| `script.json` | the narration |
| `web/chars.js` | cast, outfits, faces, props |
| `web/world.js` | castle, enemy camp, tunnel, cutaway, textures |
| `web/main.js` | the 30 shots, acting, captions |
| `web/engine.js` | renderer, ink outlines, depth of field, grade |
| `retime.py` | fits the picture to a voiceover |
| `audio.py` | sound effects and mix (effects 6 dB under the voice) |
