### The menu is seven picture doors (2026-12-27)

**What.** The seven core doors in `nav.js` (Home, Me, Life, Grow, Money, People, Universe) show art instead of a text
glyph and no longer open a hover list of links. The phone MENU opens seven picture tiles plus search and tools; the
old section list is behind MORE SECTIONS. Grow, Money, Universe and Me did not link to the sections grouped under
them (Achieve, Arena, Invest, Services, Media, Archive), so `injectGroupedDoors()` adds those as small picture doors
on the door's page. The system sections behind MORE keep their lists. Art: `assets/nav/`, cut from `assets/agents/`.

**Measured** (headless, stubbed Supabase): seven doors visible in the rail at 1366x800 and 1280x650; phone menu 14
controls (was 40 links); no broken images, horizontal overflow or page errors. Not checked on a real phone.
