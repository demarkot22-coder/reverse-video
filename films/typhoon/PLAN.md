# Typhoon: shot plan (66.85 s, 2005 frames, 196 words, voice untouched)

Narration: the owner's own script and recording, never edited or re-timed. Captions only: no effects, no music.
Place: a low coastal barangay in the Philippines, night, a typhoon; then sunrise. One connected set (the camera can fly
anywhere): a road along z, the family's stilt house at (-8.5, 2) facing the road, a creek and footbridge at z -23..-31,
a stair up a hill, a concrete evacuation centre at the top (z -49.5, y 6.5). The sea is behind the village (+z).
Cast (ours): father (ochre shirt, short windblown hair), mother (long hair, teal dress), daughter (pigtails, pink
pyjamas), son (mop hair, green pyjamas), a small brown dog, neighbours.

| # | Time | Words | Shot |
|---|---|---|---|
| 1 | 0.00-5.2 | Imagine waking up ... tearing your house apart | Straight down on the sleeping family; his eyes snap open; the camera shoots up through the tin roof; sheets rip off, palms thrash |
| 2 | 5.2-10.1 | While everyone was panicking, one father realized ... minutes | Swoop to the street, neighbours run past the lens; push to him on the porch; he looks at the water on the steps |
| 3a | 10.1-12.5 | The wind was screaming outside | Low, up at palms bent flat, a roof sheet and a chicken fly past |
| 3b | 12.5-14.6 | rain was smashing against the windows | Push to the lit window, two kids' faces behind the glass |
| 3c | 14.6-17.2 | floodwater was quickly rising | Drop to the waterline: steps and depth marks go under |
| 4 | 17.2-20.3 | they would be safe inside | Warm room, lamp, father and kids, mother asleep; slow push |
| 5 | 20.3-23.8 | But suddenly, a loud crash | Lamp flickers, they look up; at "loud crash" a tree comes through the roof; dark, shaking |
| 6 | 23.8-26.8 | A nearby tree had fallen | Crane along the fallen tree over the broken roof, then down through the hole |
| 7 | 26.8-29.1 | The father knew | Close on him in the rain coming through the hole |
| 8 | 29.1-33.2 | grabbed ... woke ... rushed | Scoops both kids; shakes mother awake; out of the door |
| 9 | 33.2-38.1 | roads flooded ... every step dangerous | Crane up over the drowned street; then low on them leaning into the wind, a sheet flies past |
| 10 | 38.1-42.1 | nowhere else to go, he spotted | Orbit him, water all round; lightning; snap to the shelter on the hill |
| 11 | 42.1-47.6 | Holding his children's hands | Front track, hands held, lamp light; then side-on over the footbridge, water tearing under it |
| 12 | 47.6-49.5 | Then disaster struck | On the stair he turns; push in, roll |
| 13 | 49.5-55.0 | A massive wave ... swallowing the path | Over their shoulders: the wave takes the village, the lamps go out one by one, it hits the bridge |
| 14 | 55.0-60.1 | daylight ... badly damaged ... mattered more | Dissolve to sunrise on still water; past the broken house; up to the hill |
| 15 | 60.1-62.4 | His entire family had survived | The hug on the steps |
| 16 | 62.4-66.85 | That night, his courage ... life and death | From his face, crane out: the stair ends in broken edge a step below them |

## Checked on the finished film

- Timing: made for this one recording. Captions and a few key moments (the crash, for one) read `src/words.json`; most cuts
  and actions have fixed times in `src/film.ts`, and the lightning in `src/weather.ts`. A new take needs those changed too.
- Captions against faces (`npm run check:captions`, 662 moments): "waking" touches the father's chin for about 0.1 s, and two
  background runners each pass behind a caption for a moment. Nothing else.
- Flashing: at most three full-frame flashes in any second (`render/flashcheck.py`), the photosensitivity limit. The first
  version had double flickers and failed, so lightning is now one soft flash a strike, never two close together.
