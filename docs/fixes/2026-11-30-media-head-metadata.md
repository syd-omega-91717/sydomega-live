### Media page head metadata separator corrected (2026-11-30)

**Why.** The source of `media.html` contained the two literal characters `\\n` between the closing `</title>` tag and the description `<meta>` element. That is text, not an HTML line break or whitespace, and can cause the description element to be parsed outside the document head.

**Fix.**
- Replaced the literal escaped separator with a real source newline in `media.html`.
- Added `scripts/tests/test_media_head_metadata_contract.py` to assert that the description is a distinct metadata element inside the head and that the literal separator does not return.

**Verified.**
- GitHub source read confirms the title and description are now on separate source lines.
- Branch comparison against `main` confirms exactly two changed files: `media.html` and the focused regression test.
- The new test asserts both the correct structure and the regression condition.

**Not done / not verified.**
- The Python test and full repository CI were not executable through the GitHub file-editing integration in this session; GitHub Actions must validate the pull request.
- No browser render or production deployment was performed.
- The separate blocking `omega-media-native.js` escaper defect remains assigned to the Claude Code owner lane and is not changed by this PR.
