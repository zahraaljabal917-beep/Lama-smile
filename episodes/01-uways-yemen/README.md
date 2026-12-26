# حكايات هدهود · الحلقة ١ · أويس القرني — realistic Yemen version (to render on your own computer)

This folder holds the look test of the realistic-Yemen style and everything a Claude Code session on your own computer needs to
build and render the full episode there. A real graphics card renders it far faster than the cloud machine (about 4 s a frame there).

- `look-test/lane.jpg`, `look-test/wide.jpg`: the approved direction so far.
- `source/`: the look-test page (Lemo-Opuscar three.js film): `index.html`, `main.js`, `yemen.js` (houses, palms, ground, walls, mountains, terrace fields), `people.js` (stylized people), `assets/hudhud.glb` (your Hudhud model).
- `audio/mix.flac`: the finished sound of episode 1 (voice + sound effects, 98.57 s, starts at t = 0 with the 4.2 s intro). `audio/timing.json`: when each voice line starts. `audio/lines.json`: the subtitle text.
- `../01-uways/source/`: the 2D episode (fonts in `fonts/`, the logo, subtitle and quiz drawing code in `film.js`).

## How to use it

1. Install [Claude Code](https://claude.com/claude-code) on your computer (Node.js 18+ and git are needed too).
2. Clone this repository and open a terminal in it: `git clone -b claude/wizardly-curie-wmqgvr https://github.com/zahraaljabal917-beep/lama-smile && cd lama-smile` (this branch holds these files until pull request #2 is merged)
3. Run `claude`, then paste the whole prompt below.

## The prompt

```text
Build and render episode 1 of my Arabic kids' series «حكايات هدهود» (Hudhud's Tales), "أويس القرني", on this computer,
using ONLY the Lemo-Opuscar library (https://github.com/lemomo-ai/lemo-opuscar, commit 439b98af08b04400f8fd8a8dd19cd773c0c96532).
Do not use any other animation kit or GitHub skill.

Setup
1. Clone Lemo-Opuscar next to this repo, check out that commit, and run `npm install` in it. Read its CLAUDE.md, AGENTS.md and
   TECHNIQUE.md first. Make sure ffmpeg is installed.
2. Copy episodes/01-uways-yemen/source/ from this repo to <lemo-opuscar>/films/hudhud-yemen/.
3. Check that the look test renders: `node core/render/still.mjs films/hudhud-yemen 1.5 --out /tmp/yem` and
   `node core/render/still.mjs films/hudhud-yemen 1.5 --q cam=wide --out /tmp/yem`. Compare them with
   episodes/01-uways-yemen/look-test/lane.jpg and wide.jpg. If WebGL runs on software rendering, read core/README.md
   (GPU / LEMO_ANGLE) and fix that first: the speed comes from the GPU.

The look (keep it)
- Environment ULTRA REALISTIC with strong contrast: you must feel you are really in Yemen. The houses are Sana'a-type
  tower houses: rough dark stone lower floors, fired-brick upper floors, white gypsum friezes, white-framed windows with wooden
  shutters and coloured qamariya fan-lights, whitewashed crenellated parapets. Add date palms, terraced fields, dusty ground,
  a real sky, and a low sun with long shadows.
- Humans stylized, NOT realistic: round heads, big kind eyes, matte cloth (people.js).
- Hudhud = assets/hudhud.glb, the main character. Its animations: Idle, LookAround, Sing, Blink, NodYes, ShakeNo,
  CrestFold, CrestRaise, WingsOpen, WingsClose, Fly, Flutter, Wave. Hide its "Perch" node except when it sits on its branch.
  Use Sing/NodYes/Wave while it narrates and Fly/Flutter when it travels.
- Content rules: the Prophet ﷺ is NEVER shown in any form. Umar and Uways have their heads wrapped in cloth with no face
  (person({ faceless: true, turban })) and are mostly seen from behind. Everyone else has a stylized face.
  Facts come only from Sahih Muslim 2542.

Fix these first (look-test notes)
- The mountains read as soft green hills: make them rocky brown-grey Yemeni highlands, far off in haze, with terraces only low down.
- Pack the village tightly on a slope: houses close together, linked by walls and narrow alleys, plus some low mud houses.
- Vary the window frames and house proportions more from house to house. Make the stones on the low walls smaller.

The film: 98.57 s, 1920×1080, 24 fps. Keep this exact shot timing (absolute seconds) so audio/mix.flac stays in sync:
  0–4.2      intro sting: Hudhud lands, crest pops, logo «حكايات هدهود» (yellow #ffc21f badge, navy #06124a text, Lalezar font),
             tag strip «مع هدهود المستكشف», then an iris closes.
  4.2–11.0   night over Qaran, Hudhud speaks (h1)
  11.0–16.0  hero shot of Hudhud on a rooftop under the moon (h2)
  16.0–22.4  fly-over of the village, night turning to dawn (y1: «وصلنا اليمن! هنا قرية قَرَن، من قبيلة مُراد.»)
  22.4–25.1  Uways walks down the lane, from behind (y2)
  25.1–30.3  inside the house: Uways serves his mother (y3)
  30.3–35.1  rooftop at dawn, looking north (y4)
  35.1–41.2  flight to Madinah (m1). Never show the Prophet ﷺ: show Madinah, palms and light only.
  41.2–48.1  Umar from behind in Madinah (m2, m3)
  48.1–53.8  map of Arabia: route Yemen → Madinah, «أكثر من 1000 كم» (d1)
  53.8–62.7  caravans arriving from Yemen, Umar asking (d2, d3)
  62.7–66.9  Umar meets Uways, both from behind, a warm glow (f1)
  66.9–71.6  Uways chooses to live among ordinary people (f2)
  71.6–81.0  the lesson: kindness to mothers (e1, e2)
  81.0–91.4  quiz «من أين كان أُوَيس؟» with two cards, اليَمَن / مِصر, a 3-2-1 countdown, the answer lights up, Hudhud cheers (q1, q2)
  91.4–98.57 end title «الحلقة ١ · أُوَيس القَرَني», Hudhud flies off (o1)
Voice start times are in episodes/01-uways-yemen/audio/timing.json: put Hudhud's mouth and gestures on them.
Subtitles: white text with a navy outline, font Baloo Bhaijaan 2 (800), at the bottom; text from audio/lines.json.
Skip m2, m3, d1, d3: those are shown as on-screen strips in Marhey instead. Fonts are in episodes/01-uways/source/fonts/.
Port the logo, strips, subtitles and quiz drawing from episodes/01-uways/source/film.js into a 2D overlay canvas over the 3D.
Keep constant motion, so no static shots.

Render
- Make the page expose window.render(t), window.DUR = 98.57, window.READY. Check about 30 stills across the film (contact sheet
  with core/render/sheet.py) before the full render.
- `node core/render/video.mjs films/hudhud-yemen --fps 24 --workers 4`, then
  `sh core/render/mux.sh films/hudhud-yemen/out/video.mp4 <mix.wav made from audio/mix.flac> hudhud-uways-yemen.mp4 24 0`.
- Copy the final mp4, a poster.jpg and the film source back into episodes/01-uways-yemen/ in this repo, then commit and push.
```
