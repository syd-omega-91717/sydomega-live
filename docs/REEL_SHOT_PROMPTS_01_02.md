# Reel shot prompts 01 and 02: invented fiction

Generation prompts for every shot of the two reels in `docs/REEL_SCREENPLAYS_01_02.md` (PR #1769; read it for the
beat sheets, timings and dialogue). Same status as the screenplays: **invented fiction, prompts only**. Nothing here has been
generated, priced, or published. No credits were spent writing it.

## How to use this file

- Every prompt is **model-agnostic plain English**: it names no artist, brand, film, real person or real place, and asks for no
  rendered text. Burn text and captions in during the edit, because generators misspell them.
- Each shot = the **STYLE BLOCK** for its reel + its **SHOT** line + the **CONTINUITY** anchor. Paste them in that order.
- **Aspect 9:16** for every clip. Generate at the model's native size and crop only if the model cannot do vertical.
- **Clip length** is the target in the table. Generate 1 to 2 s longer than needed and trim, because most models drift in the last second.
- **No speech inside clips.** Generate every clip silent and add voices, music and sound in the edit. This keeps lip-sync out of the
  generator, makes retakes cheaper, and lets the dialogue timing follow the cut. The spoken lines are listed once per reel for the voice pass.
- **Seeds and frames.** Where a shot names a *carry frame*, take the last frame of the previous clip as the start frame of this one
  so the cut matches. Otherwise generate from the text prompt, then pick the best of 3 takes.
- **Price.** Not quoted. A model's price and length limits come from its own listing at the time; get a quote before committing.

---

## Reel 01: THE SEAL (36 s)

### STYLE BLOCK (paste at the start of every Reel 01 prompt)

> Cinematic night photography look, anamorphic feel, shallow depth of field, fine film grain. Cold blue-teal shadows against
> sodium-orange rim light and one saturated red glow from a wax seal. Wet slate and stone, damp air, drifting rain. A
> mythic-fantasy city of twelve great houses, no modern objects, no signage, no readable writing anywhere. Vertical 9:16 frame.

### CHARACTER ANCHOR (HERMES, repeat verbatim where he appears)

> A lean, quick-moving young courier in a close-cut dark leather coat with a high collar, a satchel across the chest, fingerless
> gloves, short dark hair, light stubble, calm half-smile. A small winged detail on each boot heel. No weapons.

| # | Time | Clip | Prompt (after STYLE BLOCK) | Continuity |
|---|---|---|---|---|
| 1 | 0:00 | 2 s | **Extreme close macro** of a red wax seal on a folded letter, bleeding molten red light along a hairline crack that widens. Tiny sparks, thin smoke, edges of wax curling. Very shallow focus, background a dark blur. Static camera. | Establishes the red glow colour used in every later shot. |
| 2 | 0:02 | 6 s | **Tracking shot at speed**, camera low and just behind HERMES (character anchor) as he sprints along wet slate rooftops at night, clearing a chimney, one hand pinning the satchel where a red light leaks through the strap. Rain streaks, wind-blown coat, city lights of the first great house blurred below. Handheld energy. | Red leak through the satchel strap in frame. |
| 3 | 0:08 | 2 s | **Locked-off medium** of HERMES planting one foot on a roof ridge and stopping dead; the rain seems to fall slower around him. The red glow pulses once in the satchel. Camera does a very slow push in. | Carry frame from shot 2. Same coat, same strap. |
| 4 | 0:10 | 3 s | **Low following shot, front three-quarter**, HERMES now **walking** unhurried along the ridge toward the camera, calm half-smile, satchel glowing a faster red pulse, wind gone, rain thin and quiet. | Same rooftop, same light; wind is gone, so keep hair and coat still. |
| 5 | 0:13 | 3 s | **Medium, interior gate room, House Three** (cold stone, tall arched doors). A robed official lifts the sealed letter to a lens on a stand; the red wax glows; the official's expression turns to confusion. No readable text on the letter. | Letter and red wax identical to shot 1. |
| 6 | 0:16 | 3 s | **Medium close, House Six**, a scribe holds the open letter to a brass lens; the dark ink on the page slides **backward** up the sheet and off its top edge, leaving blank parchment. Scribe lowers the lens, stunned. | Same letter; ink motion is the whole shot. |
| 7 | 0:19 | 3 s | **Wide interior, House Nine archive** of tall shelves; three pairs of hands break the red wax at once and the writing lifts off the paper as **small pale birds** that scatter into the stacks. Dust and feathers hang in a shaft of light. | Same letter; the birds are the payoff. |
| 8 | 0:22 | 3 s | **Medium, House Eleven courtyard before dawn**, a well-dressed guard reads from the letter, mouth moving, **no sound or breath mist on his lips**; he stops, sets the letter down, uneasy. Cold blue pre-dawn. | Palette starts to lift toward dawn here. |
| 9 | 0:25 | 5 s | **Wide, slow dolly back**, House Twelve at dawn: pale gold light over a stone terrace, HERMES (character anchor) hands the letter to a robed RECIPIENT whose face we do not see clearly. The last red ember falls from the seal and fades. In the last second HERMES turns and walks unhurried off down the terrace steps into the gold light. Warm, calm. | Palette change from cold night to warm gold. Hermes unhurried. |
| 10 | 0:30 | 3 s | **Insert, 85 mm look**, the opened letter held in the RECIPIENT's hands, one short line of **blank, unreadable handwriting-shaped marks** (the real line is added in the edit). Soft dawn light on the page. | Burn in `WHAT WOULD YOU HAVE DONE WITH THE ANSWER?` in the edit. |
| 11 | 0:33 | 3 s | **End card**, plain black frame. | Text added in the edit. |

### Voice pass (all added in the edit, none inside the clips)

| Line | Speaker | Words | Lands on |
|---|---|---|---|
| "What is in it?" | Clerk, off-screen | 4 | shot 2 |
| "Not for you to know." | Clerk, off-screen | 5 | shot 2 to 3 |
| "Then I will run slowly." | Hermes | 5 | shot 4 (he faces camera, so a short on-camera line works if you prefer the generator to voice it) |

### Negative prompt (use if the model has one)

> No text, no letters, no signage, no logos, no watermark, no modern clothing, no vehicles, no guns, no extra fingers,
> no distorted hands, no duplicate faces, no mid-shot character swap, no flicker.

---

## Reel 02: THE FREQUENCY (42 s)

### STYLE BLOCK (paste at the start of every Reel 02 prompt)

> Cinematic natural light photography look, shallow depth of field, soft film grain, warm gold and pale ivory against deep
> shadow. Visible dust and light shafts. A mythic-fantasy world of sun temples and a great pale gate of light, no modern
> objects, no signage, no readable writing anywhere. Calm, deliberate camera. Vertical 9:16 frame.

### CHARACTER ANCHORS (repeat verbatim where they appear)

> **APOLLO:** a composed, tall, long-haired musician in a plain cream robe with a gold clasp at one shoulder, bare forearms,
> an unadorned wooden lyre, quiet exact movements, tired but steady. No crown, no weapons.
> **PUPIL:** a young person in a simple grey tunic, short hair, anxious posture, hands clasped.

| # | Time | Clip | Prompt (after STYLE BLOCK) | Continuity |
|---|---|---|---|---|
| 1 | 0:00 | 2 s | **Static macro in a black frame**: a single clear wine glass on a dark table, lit from one side. A **hairline crack** races from the rim to the foot of the glass with a tiny flash of light. No hand in frame. | Glass shape and cold rim light carry to shot 4's glasses. |
| 2 | 0:02 | 4 s | **Wide, slow push**, interior sun-temple conservatory: shafts of low gold light full of dust, a row of identical clear glasses on a long table, APOLLO (anchor) seated with the lyre, PUPIL (anchor) standing by the table. | Establishes the room, the row of glasses, both characters. |
| 3 | 0:06 | 4 s | **Close on APOLLO's hands** on the lyre strings playing a phrase; one finger slips slightly; in the background the nearest glass shows a **hairline crack**. Focus racks from hands to the cracked glass. | Carry frame from shot 2; same cream sleeves, same lyre. |
| 4 | 0:10 | 3 s | **Low-angle wide, 18 mm look**, a vast door of pale light (the Gate), tall as a cliff, shut. A pulse of white light crosses its face like a hand on a drum skin, then fades. | Gate must look like one clean seam of light. |
| 5 | 0:13 | 3 s | **Wide, city square**, a stone fountain's arc **stops in mid-air**, hangs, then drops. Pigeons freeze then scatter. Warm noon light. | Different place, same noon light. |
| 6 | 0:16 | 3 s | **Low angle, city street**, a long row of upper-floor windows goes **white**, then clear, then dark, one after another along the block. Soft light, no shattering glass. | Reads as a price, not violence. |
| 7 | 0:19 | 3 s | **Wide sky shot**, a flock of birds turns together as one shape, splits in two, then scatters across a pale sky. | Same sky as shot 4. |
| 8 | 0:22 | 4 s | **Interior, dusk**, the conservatory now with every glass cracked, long amber shadows. APOLLO (anchor) plays slowly, PUPIL (anchor) watches, worried. Slow dolly in on APOLLO. | Same room as shot 2, later light. |
| 9 | 0:26 | 4 s | **Static close on APOLLO's face** and hands as he plays one last long phrase and **holds the final note** until the string stops moving. Eyes open, steady. | Carry frame from shot 8. |
| 10 | 0:30 | 4 s | **Locked wide, empty hall at dusk**, one long shaft of fading light on a bare floor. APOLLO alone in the middle, the lyre in his lap. He lays his palm flat on the strings. Nothing else moves. | PUPIL gone. This is the lock-off for the silence. |
| 11 | 0:34 | 4 s | **Low-angle wide, Gate X**, a single **seam of light widens** down the centre of the gate, opening without any movement of dust or air. Pale gold light spreads across a bare stone floor. | Same gate as shot 4; this is its only motion. |
| 12 | 0:38 | 4 s | **End card**, plain black frame. | Text added in the edit. |

### Voice pass (all added in the edit, none inside the clips)

| Line | Speaker | Words | Lands on |
|---|---|---|---|
| "Again." | Apollo | 1 | shot 2 |
| "It cracked the glass." | Pupil | 4 | shot 3 (start) |
| "Then the glass was in tune." | Apollo | 6 | shot 3 (end), about 3 s later |
| "How many more?" | Pupil | 3 | shot 8 |
| "One." | Apollo | 1 | shot 8 |

**No audio from 0:30 to 0:38.** No music, no room tone, no voice. The picture and the burned-in caption carry it.

### Negative prompt (use if the model has one)

> No text, no letters, no signage, no logos, no watermark, no modern objects, no crown, no weapons, no extra fingers, no
> distorted hands, no duplicate faces, no mid-shot character swap, no flicker.

---

## Edit and compliance checklist (both reels)

1. **Text burned in during the edit:** hook line, the five or six spoken lines, the question insert (reel 01 shot 10) and the end card. Keep out of the top 12% and bottom 20%.
2. **Continuity pass:** compare the character against its anchor on every shot; reject any take where the face, coat, clasp or lyre changes.
3. **Rights:** record every generated asset in `docs/media-rights.json` before it is committed (the media-rights gate requires it), and note that the generator's terms are unreviewed by the owner until you have read them.
4. **Label:** both end cards read `INVENTED FICTION`. Do not describe these reels as real events or as live product features.
5. **Music and sound effects:** original or properly licensed only; no recognisable commercial track, voice or likeness.

## Not checked

- No model has been tried, so I cannot say which shots the generators can actually do. The hardest are reel 01 shot 6 (ink sliding backward), shot 7 (writing turning into birds) and reel 02 shot 5 (fountain freezing in mid-air); expect several takes or a simpler fallback (for example, a plain crossfade).
- Prices, clip-length limits and aspect-ratio support are not quoted; get them from the generator's own listing first.
- Whether an image of Hermes or Apollo already exists in `assets/` was not checked, so these prompts describe both from scratch. If an owner-approved portrait exists, using it as a start frame will match better than the text anchor.
- Timings follow the screenplays and are a plan, not a measured cut.
