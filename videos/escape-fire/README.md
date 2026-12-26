# He Set Fire to the Grass at His Own Feet

Source for a 1:10 vertical cartoon short (1080x1920, 30 fps) about a prairie escape fire. Everything is drawn in code:
canvas characters in a three.js world, synthesized sound effects, AI narration. No music.

## Rebuild

Needs Node 22+, Playwright with Chromium, ffmpeg, and Python 3 with `numpy pillow soundfile`.

```bash
bash build.sh escape-fire.mp4
```

It mixes the sound, renders 2,088 frames with 4 processes (about 15 minutes on 4 CPU cores, no GPU) and encodes the MP4.
Frames that already exist in `frames/` are skipped, so an interrupted build continues. **After changing a shot, delete its
frames first** (frame = seconds x 30), or they won't be redrawn.

## What to edit

| File | What it holds |
|---|---|
| `web/story.js` | Every shot: start time in seconds, camera, fire, characters, poses, faces |
| `web/toon.js` | The cast and hand props. `node cast.mjs` draws them all to `work/cast.png` |
| `web/world.js` | Prairie, grass, burn field, flames, smoke, sky, wagons, barn, furniture, grading |
| `web/main.js` | Puts a frame together: lighting, dissolves, captions |
| `web/timing.json` | Caption and word timings (made by `align.py`) |
| `audio.py`, `mix.py` | Sound cues, then the mix: effects 6.5 dB under the voice |
| `work/script.txt`, `work/voice.wav` | Narration text and recording |

Check a few frames without a full render:

```bash
node render.mjs stills "60,470,1800" && python3 sheet.py stills sheet.jpg 3 300
```

## Change the narration

Edit `work/script.txt`, then either record your own `work/voice.wav` or make one with
[Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (`pip install kokoro-onnx faster-whisper`; put `kokoro-v1.0.onnx` and
`voices-v1.0.bin` from its releases page in `models/`):

```bash
python3 tts.py am_fenrir 1.32
ffmpeg -y -i work/voice.wav -ar 16000 -ac 1 work/v16.wav && python3 transcribe.py work/v16.wav && python3 align.py
```

New timings move the captions only. The shot times in `web/story.js`, the cues in `audio.py`, and the length
(`DUR` in `web/story.js`, `D` in `audio.py`, `LAST` in `build.sh`) must be changed to match.

## Licences

three.js (MIT) and Archivo Black (OFL) are included; see `licenses/`.
