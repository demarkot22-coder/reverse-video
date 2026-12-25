# Eight Years Alone

Source of a 72-second vertical cartoon short (1080x1920, 30 fps): flat ink characters in a toon-lit 3D island, timed word by word
to a voiceover. Everything is drawn or synthesised by the code here: no stock footage, no samples, no music.

The voiceover, the script and the finished video are not in this repository. Put `voice.mp3` and `script.txt` next to this file to rebuild.

## Rebuild

Needs Node 22+, ffmpeg, Playwright with Chromium, and the Python environment of the repo (`.venv`, see the main README).

```bash
PY=../../.venv/bin/python
$PY -I tools/timing.py voice.mp3 script.txt work && cp work/words.json web/   # word times
node tools/look.mjs views.js sheet.jpg .5 index.html                         # quick stills; views.js: [{f:0},{f:120}]
node tools/render.mjs frames 0-2156 1 4                                      # all frames, 4 browsers, resumes if stopped
$PY -I tools/audio.py work/sfx.wav                                           # effects from the cue sheet
$PY -I tools/headroom.py voice.mp3 work/sfx.npy work/words.json              # does any effect bury a word?
$PY -I tools/mix.py voice.mp3 work/sfx.npy work/mix.wav                      # voice + effects at -7 dB, -14 LUFS
LIGHT=1 tools/finish.sh frames out/eight-years-alone.mp4 "Eight Years Alone"
```

On four CPU cores the full render takes about half an hour (software WebGL, roughly 0.8 s a frame overall).

## Where things are

| File | What it does |
|---|---|
| `web/engine.js` | renderer: toon light, shadows, ink outlines, AO, depth of field, motion blur, bloom, grade |
| `web/world.js` | the island: terrain, sea, sky, light presets, planting |
| `web/props.js`, `web/props2.js`, `web/sets.js` | hut, tally cliff, ships, coconut machine, gunpowder, weather, and the registry that shows them |
| `web/cast.js`, `web/stage.js` | the drawn characters and how they stand in the 3D world |
| `web/story1.js` to `web/story3.js` | the 29 shots: camera, acting and effects as pure functions of the frame number |
| `web/captions.js` | word-by-word captions |
| `tools/audio.py`, `tools/synth.py`, `tools/synth2.py` | cue sheet and the effect synthesisers |

Shots are pinned to frame numbers of this voiceover. A new recording needs new word times and the frame numbers in the story files moved to match.

Third-party files, with their licences beside them: three.js (MIT), Rubik and Titan One (SIL OFL 1.1).
