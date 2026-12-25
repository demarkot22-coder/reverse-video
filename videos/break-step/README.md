# Why Soldiers Can't March on Bridges

A 65 s vertical cartoon short (1080x1920, 30 fps) made in code: three.js toon renderer, canvas-drawn
cast, local TTS voice, synthesised sound effects. No footage, samples or music.

Based on the collapse of the Broughton Suspension Bridge, Salford, 12 April 1831. True: 74 men of the
60th Rifle Corps, the bridge bouncing in step, the whistled tune, one snapped bolt, a falling iron
column, about forty men in two feet of water, nobody killed, and the "break step" order that followed.
Invented for the story: the soldier who can't march, the sergeant's lines, the swing, the sign.
The inquiry also found the bolt badly made and likely to fail eventually.
Source: https://en.wikipedia.org/wiki/Broughton_Suspension_Bridge

| File | What it does |
|---|---|
| `audio/script.txt`, `audio/tts.py` | narration and the Kokoro voice (`am_fenrir`, speed 1.15) |
| `audio/timing.py` | word timings and captions -> `web/words.json` |
| `audio/sfx.py` | effects timed to the shots, mixed 6 dB under the voice |
| `web/engine.js` | toon materials, ink lines, depth of field, motion blur, grade |
| `web/world.js`, `web/char.js`, `web/tex.js` | sets and bridge physics, cast, painted textures |
| `web/story.js` | every shot: camera, acting, effects, all a pure function of time |
| `render.mjs`, `stills.sh`, `finish.sh` | frames, contact sheets, final encode + checks |

Rebuild (`npm i three@0.170 @fontsource/archivo-black @fontsource/alfa-slab-one` somewhere, Playwright available):

    node server.mjs web <node_modules> 8123 &
    node render.mjs frames 0-1958 http://127.0.0.1:8123 1080 1.25
    python audio/sfx.py audio/voice.wav mix.wav 65.3
    ./finish.sh frames mix.wav out.mp4

New voiceover: replace `audio/voice.wav`, re-run `timing.py`, then move the shot times in `web/story.js`
and the cue times in `audio/sfx.py` to the new word times.
