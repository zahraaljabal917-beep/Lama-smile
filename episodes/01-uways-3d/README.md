# حكايات هدهود · الحلقة ١ · أُوَيس القَرَني (3D)

The 3D version of episode 1. It has the same script, voice, subtitles and sound mix as the 2D v2 film in `../01-uways/`.

- **Look:** flat 2D cartoon characters with drawn faces, inside a painted 3D world. The world includes:
  - Qaran in Yemen, with stone tower houses, white trims, coloured qamariya windows, green terraces and date palms;
  - Madinah, with mud-brick houses, palm-trunk roof beams and palm groves;
  - the desert road, a camel caravan, and a relief map of Arabia.
- **Engine:** [cartoon-shorts-kit](https://github.com/WinkLore/cartoon-shorts-kit) (MIT): three.js inside Remotion. The kit's character system is used with three additions in `source/kit-turban-hood-faceless.patch`:
  - a **turban** hat;
  - a **hood** (khimar);
  - a **faceless** option: the head is wrapped in cloth and no face is ever drawn.
- **Content rules:**
  - The Prophet ﷺ is never shown in any form.
  - Umar (a Companion) and Uways are faceless, with their heads wrapped in cloth, and are mostly seen from behind.
  - Villagers, children, caravan men and Uways's mother have cartoon faces.
- **Format:** 1920×1080, 30 fps, 98.6 s. The audio is `../01-uways/` v2 `mix.wav` (−14 LUFS).

## Rebuild
1. Set up the kit as its README says: `npm install` and `npm run fetch-assets`. The skies are CC0 files from Poly Haven.
2. Apply the patch: `git apply source/kit-turban-hood-faceless.patch`.
3. Copy `source/*` to `shorts/uways/`, and copy `stills.mjs` to the kit root.
4. Put these in `shorts/uways/`: `lines.json`, `timing.json` and `dur.json` from `../01-uways/source/voice/`.
5. Put these in `public/`:
   - `audio/mix.wav`
   - `fonts/Lalezar-Regular.ttf`
   - `fonts/Marhey.ttf`
   - `fonts/Baloo.ttf`
6. Preview: `node stills.mjs Hudhud1Silent out/check 0.5 300 900 1500`.
7. Render: `npx remotion render shorts/uways/index.ts Hudhud1 out/hudhud-uways-3d.mp4 --gl=angle --concurrency=4 --crf=18`. Without a graphics card this takes about 75 minutes.
