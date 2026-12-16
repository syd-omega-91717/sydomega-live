### Tutor and Historian portraits painted (2026-12-16) (2026-12-16)

**Why.** What was wrong, and the evidence (file:line, command output, query result).

**Fix.** What changed.

**Verified.** The exact command or render, and its actual output. Before and after where it is a bug.

**Not done / not verified.** Say it plainly. An unverified item stays unverified.

**Why.** `GAP_ANALYSIS.md` (2026-11-28) left Tutor and Historian drawn in code because the vidIQ balance was 6 credits against 12 per image. The balance read 150 on 2026-12-16 (`vidiq_balance`, renewable, resets 2027-01-13).

**What.** Two 16:9 images, one `vidiq_image_generate` call, model left to vidIQ's default (it chose `gpt_image_2_6`, as for the first six), text prompt only, no reference image, no named artist or brand. Jobs `job_c891e616-4db0-46af-9a79-19101139ca2f` (Tutor, Aquarius, Wind, Hephaestus) and `job_c564f78d-61a5-490a-bdc6-8fc9a4fddf02` (Historian, Pisces, Water, Poseidon). 24 credits. The 2048x1152 originals were resized with Pillow to 640 and 960 wide, WebP quality 80 (`assets/agents/tutor-aquarius-*.webp`, `historian-pisces-*.webp`, 48-113 KB). `omega-agent-characters.js` `ART` gained both names; four `docs/media-rights.json` records (`owner-generated`, same wording as the first six, vidIQ and provider terms NOT reviewed).

**Verified.** Real render of `characters.html` (signed-in stub, 1280px): 8 `AI-painted concept` and 4 `Drawn in code` labels, all 8 images HTTP 200 with a decoded size, 0 page errors, and I looked at the screenshot: both read as hooded faceless guardians with the sign glyph on the chest, palette matching their element. `test_media_rights_gate` and `test_agent_art_assets_exist` pass (the rights gate needs the files git-tracked).

**Not done / not verified.** Merchant, Scout, Warden and Analyst are still drawn in code (Canva paintings of those four exist only inside Canva, no file, no rights record). The portraits are AI-generated: copyright protection varies by jurisdiction and no check was made that they do not resemble a third-party work; the owner must read the vidIQ and model terms before any commercial use. The generated figures are my reading of the prompt, not the owner's design approval.
