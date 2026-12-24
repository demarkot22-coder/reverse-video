# Why Mechanics Put Weights on Helicopter Blades

72 s vertical cartoon short (1080x1920, 30 fps). Everything is drawn and synthesised in code: three.js world, canvas-drawn cast, numpy sound effects.

- `script.txt`: narration · `work/PLAN.md`: shot plan · `work/words.json`: word timings of the voiceover
- `web/cast.js` characters · `web/world.js` sets and props · `web/main.js` shots, cameras, captions · `web/kit.js` toon and ink toolkit

Rebuild (put the voiceover at `work/voice.mp3`; needs Node, Playwright's Chromium, ffmpeg and Python with numpy):

    npm i
    node render.mjs work/frames 0-2158 4 1
    python3 audio.py
    ./finish.sh "Why Mechanics Put Weights on Helicopter Blades"

Audio rule: voice plus effects only, no music, effects at half the voice level (-6 dB).
