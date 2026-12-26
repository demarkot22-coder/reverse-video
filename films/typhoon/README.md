# Typhoon short

A 67-second vertical short (1080x1920, 30 fps), drawn entirely in code with three.js: one father gets his family out of a
typhoon. This folder redraws the same picture. **The narration recording and the finished video are not included**, so keep
your own copies of both.

To change something, open this repository in a Claude Code cloud session, upload the narration again and say what you want
changed. To do it by hand:

## Make the film

Linux, Node 22, Python 3 and ffmpeg. No graphics card needed. `npm run setup` names anything that is missing.

```bash
cd films/typhoon
npm ci
npm run setup
npm run film
npm run finish -- /path/to/voice.mp3
```

`npm run film` draws all 2005 frames: about 40 minutes on 4 cores, with 2 GB of memory for each. Stop and restart it whenever
you like. `npm run finish` adds the narration (volume and peak limiting only) and writes `out/typhoon.mp4`.

To look at a few moments first, without the long render (times in seconds; pictures go to `out/stills`):

```bash
npm run stills -- "5,21,51.5"
```

## What is where

| File | Holds |
|---|---|
| `PLAN.md` | the shot list, and what was checked on the finished film |
| `src/film.ts` | the shots: cameras, acting, timing |
| `src/cast.ts` | the characters, drawn and posed in code |
| `src/world.ts`, `src/mat.ts` | the village, house, bridge and shelter, and their painted surfaces |
| `src/weather.ts`, `src/looks.ts` | sky, rain, flood, wave and lightning; the light and colour of each scene |
| `src/words.json`, `src/script.txt` | when each word is spoken (the captions use this), and the script |
| `render/` | drawing frames on a plain processor, joining them, and the checks |

The film is timed to one recording. A new recording needs new times in `src/words.json` and changes to the fixed times in
`src/film.ts` and `src/weather.ts`.

## Licences

Code: MIT, like the rest of this repository. `src/util.ts` and `src/types.ts` come from style-short (MIT,
`LICENSE-style-short.txt`). Fonts: Archivo Black and Inter, SIL Open Font License (texts in `fonts/`).
