### Daily Three film poster cropped to 21:9, card 50px shorter (2026-12-19)

**Why.** The three Daily Three cards share one grid row, so the 16:9 film poster (376×212) set the row height at 302px and the Oracle and Quiz cards carried ~170px of empty space between text and button. Measured at 1440×900 (`daily.js`): `.odl-card` h302, `.odl` section h399; screenshot read.

**Fix.** `omega-daily.js:157`: `.odl-poster` `aspect-ratio` 16/9 → 21/9 (image is `object-fit:cover`, its title is centred, so the crop only trims sky). One value.

**Verified.** Same script after: poster 212→161px, cards 302→252px, section 399→348px. Screenshot read: title text of the poster fully visible, button rows unchanged. `verify-runtime.js` PASS (18 pages), `audit.py` 0 critical / 8 warnings, `omega-registry.py --check` matches.

**Not done / not verified.** The two text cards still hold ~120px of empty space; a real fix is giving them content (e.g. yesterday's score or streak), not more CSS. The inline `<video>` that replaces the poster on play is still 16:9 (`omega-daily.js:159`), so the card grows when a film plays; not rendered. Phone layout not re-measured. Only one film poster seen.
