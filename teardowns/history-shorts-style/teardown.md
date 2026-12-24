# "The odd genius" history shorts: style teardown

Source: three uploaded files (a rocket-arrow cart, storm oil at sea, gaps in railway rails). 720x1280, 30 fps. Creator, views and dates unknown.
Analysed 2026-12-24 with the reverse-video skill. Tags: (measured) script numbers, (heard) audio models, (seen) frames, (inferred) judgement.

## The style in one paragraph

A 65-second true-ish history story told as a joke with a payoff. Flat, thick-outlined cartoon people stand like cardboard cut-outs in a fully lit 3D world, and the camera never stops moving. One narrator talks almost without a breath. Every word appears on screen as he says it. Somebody does something that looks stupid, everyone mocks them, and the physics proves them right in the last five words.

**What defines it**, by how much each changes the feel:
1. The story shape: a strange act first, the reason held back until about two thirds in, the disaster on the last word (seen, all three).
2. Flat 2D faces in deep 3D sets (seen).
3. A camera that always glides, with shots joined by crossfades instead of hard cuts (seen).
4. One- or two-word captions, always at the same height (measured).
5. Wall-to-wall narration (measured).

## Hard numbers

| Metric | Cart | Oil | Rail | Style |
|---|---|---|---|---|
| Length (s) | 66.9 | 64.6 | 65.2 | **about 65** |
| Words per minute while talking | 215 | 229 | 201 | **about 215** |
| Share of time talking (%) | 98.1 | 99.8 | 99.7 | **almost all** |
| Words in the first 3 s | 10 | 12 | 9 | **about 10** |
| Words per caption (typical) | 1 | 1 | 1 | **1** |
| Caption hold (s) | 0.25 | 0.25 | 0.25 | **0.25** |
| Caption centre (% down the frame) | 70.5 | 70.5 | 70.5 | **70.5** |
| Caption height (% of frame) | 4.27 | 4.37 | 4.38 | **about 4.4** |
| Loudness (LUFS) | -14.1 | -14.0 | -14.1 | **-14** |
| Non-voice layer against the voice (dB) | -16.8 | -21.8 | -20.0 | **about -20** |

All (measured). The automatic cut counts (6 to 18 a minute) are **not reliable here**: the detector can't see dissolves and reported one 36-second "shot" that contains many. By eye the scene changes every 2 to 5 seconds (seen).

## 1. Script and structure

Archetype: story plus myth-bust ("he looked mad, he was right").

| Rough time | Beat | Job |
|---|---|---|
| 0-3 s | A person does one baffling, specific thing | Hook: no greeting, no setup |
| 3-10 s | The threat arrives | Stakes |
| 5-20 s | An authority figure mocks them; one quotable joke | Doubt, comedy |
| 20-40 s | The hero stays calm and carries on; pressure grows | Open loop: why? |
| 38-55 s | "Here's the real reason", with an everyday comparison | Explanation |
| Last 5-8 s | The mechanism fires; the doubters or enemies lose | Payoff on the final words, no call to action |

**Language**: present tense, third person, nearly no "I" (measured: 0 to 0.5 per 100 words), 1 or 2 questions, always inside dialogue.

**The formula**, in new words:
1. *[Person] is [doing something absurd] to [important object], while [danger] gets closer.*
2. *[Boss] asks: are we [sensible goal] or [silly comparison]?*
3. *They say nothing and keep going.*
4. *[Things look worse; the critics look right.]*
5. *What's really happening: [mechanism], like [kitchen-table comparison].*
6. *[The danger hits. The absurd thing works.]*

## 2. Editing and camera

- Crossfades of roughly 8 frames, with both shots still moving through the fade (seen: five strips).
- The camera pushes, cranes, orbits or follows on every shot; nothing is locked off (seen). The measuring script calls it "handheld push/pull" in all three (measured).
- Close-up insert shots explain the mechanism, often with a glow or colour change to show heat or energy (seen).

## 3. Captions

White heavy grotesque, sentence case, with punctuation, thick black outline and a small drop shadow. Closest free match: Libre Franklin Black (inferred). Words switch instantly: no pop, no fade, no highlight colour (seen).

## 4. Look

- Round white heads, dot or ring eyes, thin black limbs, clothes and hats doing all the characterisation (seen).
- Saturated 3D sets, blue sky, warm key light, one strong colour per location (seen).
- Light tells time: day, storm, night and dawn all appear (seen).

## 5. Sound

- One male narrator, loud and steady, mixed to -14 LUFS (measured).
- **Rail**: a music bed plays from start to finish. The audio model's best guess is "tense suspense music" (0.58), then "corporate upbeat" (0.29). Of 19 possible sound effects it named only one with confidence, a coin sound; 16 were part of the music (heard).
- **Cart and oil**: both have the same kind of continuous layer, about 17 and 22 dB under the voice (measured). The model run that would confirm it is music wasn't finished, so treat that as likely, not proven (inferred).

## 6. Why it works (inferred)

The hook asks a question the viewer can't answer, and the answer is held back for 40 seconds. The mockery gives the viewer someone to disagree with. The explanation uses something they've touched (soup, a coin), so it lands in one sentence. Then the video stops the moment it pays off.

## 7. Recreated in `shorts/rotor-weights`

| Element | Theirs | Ours | Why different |
|---|---|---|---|
| Characters | White round heads | Coloured bean heads, own cast | Their characters are theirs |
| Transitions | About 8-frame crossfades | 8 frames, plus 4 hard cuts for jokes | Matches |
| Captions | 1-2 words, 70.5% down | 1-2 words, 72.7% down | Matches |
| Pace | About 215 wpm | About 177 wpm | Set by the voiceover |
| Length | 65 s | 72 s | Same words, slower read |
| Light | Day, storm, night | Always sunny | Cartoon workflow rule |
| Under the voice | Quiet music bed (confirmed in rail) | Effects only, half the voice level | Cartoon workflow rule: no music |

## 8. Confidence and open questions

- Not known: the creator, views, retention, or the exact font.
- Music confirmed in one of three videos; the other two weren't run through the listening models to the end.
- Shot counts are by eye, not measured.
