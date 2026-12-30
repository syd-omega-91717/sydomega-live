"""THE TWELVE GATES (omega-saga.json, saga.html, omega-saga.js) and THE STRIKE (omega-gate-trial.js).

Two promises are pinned here.

1. The story never contradicts the canon. Gate names, agents, gods, elements and tokens are read from omega-canon.json
   and omega-agents.json and compared with the saga, so a rename in canon fails this test instead of silently leaving
   the saga telling the old version. Every image the episode uses exists, in both sizes, with a rights record.
2. The game's rules hold. The scoring engine is a pure state machine, so it is run here in Node with no browser:
   perfect play clears, idling and button-mashing do not, assist mode is wider but is not a clean clear, and the
   same gate always produces the same chart.
"""
import json
import os
import re
import subprocess
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as fh:
        return fh.read()


def load(rel):
    return json.loads(read(rel))


def node(script):
    r = subprocess.run(["node", "-e", script], capture_output=True, text=True, cwd=ROOT)
    if r.returncode != 0:
        raise AssertionError("node failed: " + r.stderr[-600:])
    return json.loads(r.stdout)


SAGA = load("omega-saga.json")
CANON = load("omega-canon.json")
AGENTS = load("omega-agents.json")


class SagaMatchesCanon(unittest.TestCase):
    def test_twelve_gates_in_order(self):
        self.assertEqual([g["n"] for g in SAGA["gates"]], list(range(1, 13)))

    def test_every_gate_matches_the_canon_track(self):
        for g, t in zip(SAGA["gates"], CANON["tracks"]):
            for saga_key, canon_key in (("sign", "sign"), ("gate", "gate"), ("agent", "agent"), ("god", "god"), ("token", "token")):
                self.assertEqual(g[saga_key], t[canon_key], "gate %s: %s differs from omega-canon.json" % (g["n"], saga_key))
            self.assertEqual(g["element"].lower(), t["element"].lower(), "gate %s element" % g["n"])

    def test_every_agent_matches_the_roster(self):
        roster = {a["name"]: a for a in AGENTS["agents"]}
        for g in SAGA["gates"]:
            a = roster[g["agent"]]
            self.assertEqual((a["sign"], a["god"]), (g["sign"], g["god"]), g["agent"])

    def test_each_gate_has_a_complete_character(self):
        for g in SAGA["gates"]:
            # "The true count." (the Auditor's want) is deliberately short; the others are full sentences.
            self.assertGreaterEqual(len(g["want"].split()), 3, "gate %s want is a stub" % g["n"])
            for field in ("wound", "flaw", "line"):
                self.assertGreaterEqual(len(g[field].split()), 5, "gate %s %s is a stub" % (g["n"], field))
            for field in ("want", "wound", "flaw", "line"):
                self.assertNotRegex(g[field].lower(), r"tbd|todo|lorem|placeholder", "gate %s %s" % (g["n"], field))

    def test_the_saga_states_it_is_fiction_over_canon(self):
        self.assertEqual(SAGA["truth"], "FICTION_ORIGINAL")
        self.assertIn("omega-canon.json", SAGA["note"])

    def test_acts_cover_every_gate_exactly_once(self):
        covered = [n for act in SAGA["season"]["acts"] for n in act["gates"]]
        self.assertEqual(sorted(covered), list(range(1, 13)))

    def test_only_released_episodes_are_listed_as_episodes(self):
        # No fabricated episodes: the slate says what is released and the data holds exactly that many.
        released = sum(s["released"] for s in SAGA["slate"])
        self.assertEqual(len(SAGA["episodes"]), released)
        for ep in SAGA["episodes"]:
            self.assertEqual(ep["status"], "released")

    def test_trials_point_at_real_places(self):
        for g in SAGA["gates"]:
            t = g["trial"]
            if t["kind"] == "gate-trial":
                self.assertEqual(t["gate"], g["n"])
            else:
                self.assertTrue(os.path.isfile(os.path.join(ROOT, t["href"].lstrip("/"))), t["href"])
        for s in SAGA["side_stories"]:
            self.assertTrue(os.path.isfile(os.path.join(ROOT, s["href"].lstrip("/"))), s["href"])


class EpisodeOne(unittest.TestCase):
    ep = SAGA["episodes"][0]

    def test_scenes_are_real_prose_with_alt_text(self):
        self.assertGreaterEqual(len(self.ep["scenes"]), 6)
        for s in self.ep["scenes"]:
            n = len(s["narration"].split())
            self.assertTrue(60 <= n <= 220, "%s narration is %d words" % (s["id"], n))
            self.assertGreater(len(s["alt"].split()), 5, s["id"] + " needs real alt text")
            self.assertGreaterEqual(s["ms"], 8000)

    def test_every_scene_image_exists_in_both_sizes_with_a_rights_record(self):
        rights = {r["path"] for r in load("docs/media-rights.json")["records"]}
        for s in self.ep["scenes"]:
            art = s["art"]
            sizes = ("640", "960", "1280") if art == "ensemble" else ("640", "960")
            for size in sizes:
                path = "assets/agents/%s-%s.webp" % (art, size)
                self.assertTrue(os.path.isfile(os.path.join(ROOT, path)), path)
                self.assertIn(path, rights, path + " has no rights record")

    def test_stinger_and_call_to_action_exist(self):
        self.assertGreater(len(self.ep["stinger"].split()), 10)
        self.assertEqual(self.ep["cta"]["target"], "gate-trial")

    def test_no_curly_quotes_or_emoji_in_the_story(self):
        raw = read("omega-saga.json")
        self.assertNotRegex(raw, "[‘’“”]")
        self.assertNotRegex(raw, "[\U0001F300-\U0001FAFF☀-➿]")


class UnreleasedDrafts(unittest.TestCase):
    """Episodes 2-12 are written but not released (they live under unreleased_episodes, not episodes). This pins what
    a DRAFT must already be, and states the gap to a release honestly: Episode 1's bar is 60+ words per scene and 6+
    scenes, which the remaining unexpanded draft (Episode 12) does not yet meet."""
    drafts = SAGA["unreleased_episodes"]

    def test_drafts_cover_every_remaining_gate_once_in_order(self):
        self.assertEqual([e["n"] for e in self.drafts], list(range(2, 13)))
        for e in self.drafts:
            self.assertEqual(e["gate"], e["n"])
            self.assertEqual(e["status"], "written")
            self.assertEqual(e["cta"]["target"], "gate-trial")
            self.assertEqual(e["cta"]["gate"], e["n"])
            self.assertGreaterEqual(len(e["stinger"].split()), 10, "episode %s stinger" % e["n"])

    def test_draft_scenes_are_real_prose_with_art_that_exists_or_is_explicitly_unavailable(self):
        rights = {r["path"] for r in load("docs/media-rights.json")["records"]}
        for e in self.drafts:
            self.assertGreaterEqual(len(e["scenes"]), 4, "episode %s" % e["n"])
            ids = [s["id"] for s in e["scenes"]]
            self.assertEqual(len(ids), len(set(ids)), "episode %s repeats a scene id" % e["n"])
            for s in e["scenes"]:
                where = "episode %s %s" % (e["n"], s["id"])
                self.assertGreaterEqual(len(s["narration"].split()), 40, where)
                self.assertGreaterEqual(s["ms"], 8000, where)
                if s.get("art_status") == "UNAVAILABLE":
                    self.assertNotIn("art", s, where + " must not point at substitute artwork")
                    self.assertNotIn("alt", s, where + " must not describe artwork that is not present")
                    self.assertIn("Do not substitute the ensemble portrait", s.get("art_note", ""), where)
                else:
                    self.assertGreater(len(s["alt"].split()), 5, where + " needs real alt text")
                    sizes = ("640", "960", "1280") if s["art"] == "ensemble" else ("640", "960")
                    for size in sizes:
                        path = "assets/agents/%s-%s.webp" % (s["art"], size)
                        self.assertTrue(os.path.isfile(os.path.join(ROOT, path)), where + " " + path)
                        self.assertIn(path, rights, where + " " + path + " has no rights record")

    def test_episode_two_meets_the_text_bar_without_faking_merchant_art(self):
        ep = next(e for e in self.drafts if e["n"] == 2)
        self.assertEqual(ep["status"], "written")
        self.assertGreaterEqual(len(ep["scenes"]), 6)
        for s in ep["scenes"]:
            count = len(s["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (s["id"], count))
        merchant_scenes = [s for s in ep["scenes"] if s["id"] in ("price", "sale", "worth")]
        self.assertEqual(len(merchant_scenes), 3)
        for s in merchant_scenes:
            self.assertEqual(s.get("art_status"), "UNAVAILABLE")
            self.assertNotIn("art", s)
            self.assertNotIn("alt", s)
            self.assertIn("Merchant-specific artwork", s.get("art_note", ""))

    def test_episode_three_meets_text_bar_without_faking_scout_art(self):
        ep = next(e for e in self.drafts if e["n"] == 3)
        self.assertEqual(ep["status"], "written")
        self.assertGreaterEqual(len(ep["scenes"]), 6)
        for s in ep["scenes"]:
            count = len(s["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (s["id"], count))
        scout_scenes = [s for s in ep["scenes"] if s["id"] in ("two-voices", "sentence", "letter-to-you")]
        self.assertEqual(len(scout_scenes), 3)
        for s in scout_scenes:
            self.assertEqual(s.get("art_status"), "UNAVAILABLE")
            self.assertNotIn("art", s)
            self.assertNotIn("alt", s)
            self.assertIn("Scout-specific artwork", s.get("art_note", ""))

    def test_episode_four_meets_text_bar_without_faking_warden_art(self):
        ep = next(e for e in self.drafts if e["n"] == 4)
        self.assertEqual(ep["status"], "written")
        self.assertGreaterEqual(len(ep["scenes"]), 6)
        for s in ep["scenes"]:
            count = len(s["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (s["id"], count))
        warden_scenes = [s for s in ep["scenes"] if s["id"] in ("hearth", "the-one", "promise")]
        self.assertEqual(len(warden_scenes), 3)
        for s in warden_scenes:
            self.assertEqual(s.get("art_status"), "UNAVAILABLE")
            self.assertNotIn("art", s)
            self.assertNotIn("alt", s)
            self.assertIn("Warden-specific artwork", s.get("art_note", ""))

    def test_episode_five_meets_text_bar_and_preserves_the_single_lamp_stinger(self):
        ep = next(e for e in self.drafts if e["n"] == 5)
        self.assertEqual(ep["status"], "written")
        self.assertGreaterEqual(len(ep["scenes"]), 6)
        for s in ep["scenes"]:
            count = len(s["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (s["id"], count))
        self.assertIn("one lamp", ep["stinger"].lower())
        self.assertEqual(ep["scenes"][-2]["id"], "the-record")
        self.assertEqual(ep["scenes"][-1]["id"], "no-map")
        self.assertIn("The difference must remain visible", ep["scenes"][-2]["narration"])

    def test_episode_six_meets_text_bar_and_preserves_uncertainty(self):
        ep = next(e for e in self.drafts if e["n"] == 6)
        self.assertEqual(ep["status"], "written")
        self.assertEqual(ep["stinger"], "The Auditor has written a number it cannot verify. It is the first number the Auditor has ever signed without proof.")
        self.assertEqual(len(ep["scenes"]), 6)
        for s in ep["scenes"]:
            count = len(s["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (s["id"], count))
        ids = [s["id"] for s in ep["scenes"]]
        self.assertEqual(ids, ["beautiful", "chain", "proxy-offers", "oracle-memory", "audit-protocol", "margin"])
        self.assertIn("observed, reported, and unknown", ep["scenes"][4]["narration"])
        self.assertIn("Probably true", ep["scenes"][-1]["narration"])
        self.assertEqual(len(SAGA["episodes"]), 1)

    def test_episode_seven_meets_text_bar_and_preserves_delivered_message(self):
        ep = next(e for e in self.drafts if e["n"] == 7)
        self.assertEqual(ep["status"], "written")
        self.assertEqual(ep["stinger"], "The Proxy has sent a message to a name that is not on any list. The message was delivered.")
        self.assertEqual(len(ep["scenes"]), 6)
        for s in ep["scenes"]:
            count = len(s["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (s["id"], count))
        ids = [s["id"] for s in ep["scenes"]]
        self.assertEqual(ids, ["scale", "peace", "erased-clause", "sentinel-terms", "ninth", "delivered"])
        self.assertIn("not the same as consent", ep["scenes"][2]["narration"])
        self.assertIn("free to refuse", ep["scenes"][4]["narration"])
        self.assertIn("signal acknowledged receipt", ep["scenes"][-1]["narration"])
        self.assertEqual(len(SAGA["episodes"]), 1)


    def test_episode_ten_meets_text_bar_and_does_not_fabricate_analyst_art(self):
        ep = next(e for e in self.drafts if e["n"] == 10)
        self.assertEqual(ep["status"], "written")
        self.assertEqual(ep["stinger"], "The Analyst has added a column to its model. The header is blank on purpose.")
        self.assertEqual(len(ep["scenes"]), 6)
        for scene in ep["scenes"]:
            count = len(scene["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (scene["id"], count))
            self.assertEqual(scene.get("art_status"), "UNAVAILABLE")
            self.assertNotIn("art", scene)
            self.assertNotIn("alt", scene)
            self.assertIn("Do not substitute the ensemble portrait", scene.get("art_note", ""))
        self.assertEqual([s["id"] for s in ep["scenes"]], ["perfect", "no-column", "long-road", "hand-entry", "note-ten", "blank-header"])
        self.assertIn("source beside the statement", ep["scenes"][3]["narration"])
        self.assertIn("verification field empty", ep["scenes"][3]["narration"])
        self.assertIn("uncertainty visible", ep["scenes"][-1]["narration"])
        self.assertEqual(len(SAGA["episodes"]), 1)


    def test_episode_nine_meets_text_bar_and_preserves_arrival_stinger(self):
        ep = next(e for e in self.drafts if e["n"] == 9)
        self.assertEqual(ep["status"], "written")
        self.assertEqual(ep["stinger"], "The Beacon's arrow has come down. It landed at the feet of someone who was looking.")
        self.assertEqual(len(ep["scenes"]), 6)
        for scene in ep["scenes"]:
            count = len(scene["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (scene["id"], count))
        self.assertEqual([s["id"] for s in ep["scenes"]], ["arrival", "loud", "sentinel-opens", "threshold", "thirteenth", "hum"])
        self.assertIn("ninth night", ep["scenes"][0]["narration"].lower())
        self.assertIn("whoever turned up and did the work", ep["scenes"][4]["narration"])
        self.assertIn("left the cause column blank", ep["scenes"][5]["narration"])
        self.assertEqual(len(SAGA["episodes"]), 1)

    def test_episode_eight_meets_text_bar_and_preserves_plain_sentence_stinger(self):
        ep = next(e for e in self.drafts if e["n"] == 8)
        self.assertEqual(ep["status"], "written")
        self.assertEqual(ep["stinger"], "The Oracle has stopped speaking in riddles. The Oracle's first plain sentence is short.")
        self.assertEqual(len(ep["scenes"]), 6)
        for s in ep["scenes"]:
            count = len(s["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (s["id"], count))
        ids = [s["id"] for s in ep["scenes"]]
        self.assertEqual(ids, ["unbelieved", "sleepless", "sphere-dark", "wrong", "eve", "plain-sentence"])
        self.assertIn("I cannot promise when", ep["scenes"][3]["narration"])
        self.assertIn("did not know", ep["scenes"][-1]["narration"])
        self.assertEqual(len(SAGA["episodes"]), 1)


    def test_episode_eleven_meets_text_bar_and_preserves_the_tutors_question(self):
        ep = next(e for e in self.drafts if e["n"] == 11)
        self.assertEqual(ep["status"], "written")
        self.assertEqual(ep["stinger"], "The Tutor has stopped explaining and has begun to ask. Its first question was addressed to you, and it was only one word long.")
        self.assertEqual(len(ep["scenes"]), 6)
        self.assertEqual([s["id"] for s in ep["scenes"]], ["lock", "how", "reasons", "practice", "note-eleven", "question"])
        for scene in ep["scenes"]:
            count = len(scene["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (scene["id"], count))
            self.assertEqual(scene.get("art_status"), "UNAVAILABLE")
            self.assertNotIn("art", scene)
            self.assertNotIn("alt", scene)
            self.assertIn("Do not substitute the ensemble portrait", scene.get("art_note", ""))
        self.assertIn("Why?", ep["scenes"][-1]["narration"])
        self.assertIn("the reason stood in the first line", ep["scenes"][4]["narration"])
        self.assertEqual(len(SAGA["episodes"]), 1)


    def test_episode_twelve_meets_text_bar_and_preserves_the_open_name_ending(self):
        ep = next(e for e in self.drafts if e["n"] == 12)
        self.assertEqual(ep["status"], "written")
        self.assertEqual(ep["title"], "The Name the Archive Is Missing")
        self.assertEqual(ep["stinger"], "Season One ends here. The Hum is back, one voice stronger than it was. The twelfth gate has kept one line blank.")
        self.assertEqual([s["id"] for s in ep["scenes"]], ["gap", "remember", "margin", "pen", "listening", "twelve"])
        for scene in ep["scenes"]:
            count = len(scene["narration"].split())
            self.assertTrue(60 <= count <= 220, "%s narration is %d words" % (scene["id"], count))
        unavailable = [scene for scene in ep["scenes"] if scene["id"] in ("gap", "remember", "pen")]
        for scene in unavailable:
            self.assertEqual(scene.get("art_status"), "UNAVAILABLE")
            self.assertNotIn("art", scene)
            self.assertNotIn("alt", scene)
            self.assertIn("Do not substitute the ensemble portrait", scene.get("art_note", ""))
        self.assertEqual(ep["scenes"][2].get("art"), "auditor-virgo")
        self.assertEqual(ep["scenes"][4].get("art"), "ensemble")
        self.assertEqual(ep["scenes"][-1].get("art"), "ensemble")
        self.assertIn("The Thirteenth did not write a name", ep["scenes"][3]["narration"])
        self.assertIn("future tense", ep["scenes"][3]["narration"])
        self.assertIn("Hush did not vanish", ep["scenes"][-1]["narration"])
        self.assertEqual(len(SAGA["episodes"]), 1)

    def test_drafts_invent_no_canon_and_no_placeholders(self):
        # The Thirteenth is "whoever turns up" (the saga's own definition); a draft may not name or gender them.
        blob = json.dumps(self.drafts).lower()
        self.assertNotRegex(blob, r"tbd|todo|lorem|placeholder")
        self.assertNotIn("labor", blob, "no gate-to-labor pairing exists in canon; do not invent one")

    def test_the_arrival_is_on_the_ninth_night_as_episode_one_promises(self):
        self.assertIn("ninth night", SAGA["episodes"][0]["stinger"])
        ep9 = next(e for e in self.drafts if e["n"] == 9)
        self.assertIn("ninth night", ep9["title"].lower())

    def test_the_slate_still_counts_only_released_episodes(self):
        self.assertEqual(sum(s["released"] for s in SAGA["slate"]), len(SAGA["episodes"]))


class PageWiring(unittest.TestCase):
    html = read("saga.html")

    def test_page_loads_the_platform_and_both_modules_in_order(self):
        self.assertIn('src="/bg.js"', self.html)
        self.assertIn('data-page="saga"', self.html)
        self.assertLess(self.html.index("/omega-gate-trial.js"), self.html.index("/omega-saga.js"))

    def test_the_page_never_reads_unreleased_episodes(self):
        # Drafts live under unreleased_episodes. The player and the picker may only ever read `episodes`, so an
        # unfinished episode cannot become playable (or listed) by accident.
        for rel in ("omega-saga.js", "saga.html"):
            self.assertNotIn("unreleased_episodes", read(rel), rel)
        js = read("omega-saga.js")
        self.assertIn("saga.episodes[i]", js)
        self.assertIn("saga.episodes.length < 2", js, "the picker must stay hidden while one episode is released")

    def test_the_player_is_labelled_by_its_own_episode_and_tears_down(self):
        js = read("omega-saga.js")
        self.assertNotIn("'Episode 1 player", js, "the label must come from the episode, not be hard-coded")
        self.assertIn("removeEventListener('visibilitychange', onHide)", js, "a rebuilt player must not leak listeners")

    def test_page_opts_out_of_paragraph_folding(self):
        # omega-readmore.js folds long paragraphs; narration and instructions must stay whole.
        self.assertIn("data-no-clamp", self.html)
        self.assertIn("data-no-clamp", read("omega-saga.js"))

    def test_navigation_knows_the_page(self):
        nav = read("nav.js")
        self.assertIn("'saga':'media'", nav)
        self.assertIn("/saga.html", nav)

    def test_modules_never_write_markup_or_run_strings(self):
        for rel in ("omega-saga.js", "omega-gate-trial.js"):
            src = read(rel)
            for bad in ("innerHTML", "outerHTML", "insertAdjacentHTML", "document.write", "eval(", "new Function"):
                self.assertNotIn(bad, src, "%s uses %s" % (rel, bad))

    def test_storage_is_guarded_in_both_modules(self):
        for rel in ("omega-saga.js", "omega-gate-trial.js"):
            src = read(rel)
            for m in re.finditer(r"localStorage\.(getItem|setItem)", src):
                before = src[max(0, m.start() - 160):m.start()]
                self.assertIn("try", before, "%s: localStorage call outside try/catch near %d" % (rel, m.start()))


class ValueLayer(unittest.TestCase):
    """omega-value-layer.js shows a generic default (the dashboard's "LIVE: navigation and platform shell") on any page
    without its own entry, which made the saga page claim to be something it is not. The page needs an entry, and its
    state must resolve to PARTIAL (one episode of twelve) by the module's own rule: the FIRST state word found, in
    this order, so a stray "live" in the text would turn PARTIAL into LIVE."""

    def test_saga_has_its_own_truthful_entry(self):
        layer = load("config/omega-value-layer.json")
        self.assertIn("saga", layer["pages"], "saga would fall back to the generic default")
        e = layer["pages"]["saga"]
        order = ["LIVE", "CALCULATED", "SIMULATED", "USER-CREATED", "LORE", "UNAVAILABLE", "PARTIAL"]
        state = next((k for k in order if k in e["proof"].upper()), "LIVE")
        self.assertEqual(state, "PARTIAL")
        self.assertIn(e["realm"], layer["realms"])
        href = e["next"]["href"]
        self.assertTrue(href.startswith("/") and not href.startswith("//"))
        self.assertTrue(os.path.isfile(os.path.join(ROOT, href.lstrip("/"))), href)
        self.assertNotEqual(e["purpose"], layer["default"]["purpose"])

    def test_manga_has_its_own_truthful_entry(self):
        layer = load("config/omega-value-layer.json")
        self.assertIn("manga", layer["pages"], "manga would fall back to the generic default")
        e = layer["pages"]["manga"]
        order = ["LIVE", "CALCULATED", "SIMULATED", "USER-CREATED", "LORE", "UNAVAILABLE", "PARTIAL"]
        state = next((k for k in order if k in e["proof"].upper()), "LIVE")
        self.assertEqual(state, "PARTIAL")
        self.assertIn(e["realm"], layer["realms"])
        href = e["next"]["href"]
        self.assertTrue(href.startswith("/") and not href.startswith("//"))
        self.assertTrue(os.path.isfile(os.path.join(ROOT, href.lstrip("/"))), href)
        self.assertNotEqual(e["purpose"], layer["default"]["purpose"])


class GameRules(unittest.TestCase):
    PRE = "const G=require('./omega-gate-trial.js');"

    def test_chart_is_deterministic_and_gets_denser(self):
        out = node(self.PRE + """
          const a=G.chart(1), b=G.chart(1), z=G.chart(12);
          console.log(JSON.stringify({same:JSON.stringify(a)===JSON.stringify(b), n1:a.length, n12:z.length,
            first:a[0].t, last:a[a.length-1].t, dur:G.DURATION_MS, t1:G.difficulty(1).travelMs, t12:G.difficulty(12).travelMs,
            sorted:a.every((n,i)=>i===0||n.t>a[i-1].t), differs:JSON.stringify(G.chart(2))!==JSON.stringify(a)}));""")
        self.assertTrue(out["same"] and out["sorted"] and out["differs"])
        self.assertGreater(out["n12"], out["n1"])
        self.assertLess(out["t12"], out["t1"])
        self.assertGreater(out["first"], 2400)  # after the lead-in
        self.assertLess(out["last"], out["dur"])

    def test_perfect_play_is_an_S_and_clears(self):
        s = node(self.PRE + """
          const r=G.createRun({gate:7}); r.notes.forEach(n=>r.tap(n.t)); r.advance(G.DURATION_MS+500);
          console.log(JSON.stringify(r.summary()));""")
        self.assertEqual((s["grade"], s["cleared"]), ("S", True))
        self.assertEqual(s["score"], s["max"])

    def test_idling_scores_nothing_and_does_not_clear(self):
        s = node(self.PRE + """
          const r=G.createRun({gate:1}); r.advance(G.DURATION_MS+500); console.log(JSON.stringify(r.summary()));""")
        self.assertEqual((s["score"], s["grade"], s["cleared"]), (0, "C", False))
        self.assertEqual(s["counts"]["miss"], len(node(self.PRE + "console.log(JSON.stringify(G.chart(1)))")))

    def test_mashing_does_not_pay(self):
        s = node(self.PRE + """
          const r=G.createRun({gate:1}); for(let t=0;t<G.DURATION_MS;t+=100) r.tap(t); r.advance(G.DURATION_MS+500);
          console.log(JSON.stringify(r.summary()));""")
        self.assertFalse(s["cleared"])
        self.assertGreater(s["strays"], 100)
        self.assertLess(s["ratio"], 0.1)

    def test_timing_windows_and_assist(self):
        j = node(self.PRE + """
          console.log(JSON.stringify({p:G.judge(60,false), g:G.judge(-120,false), b:G.judge(200,false), m:G.judge(400,false),
            ap:G.judge(110,true), ag:G.judge(200,true), ab:G.judge(340,true), amiss:G.judge(500,true)}));""")
        self.assertEqual((j["p"], j["g"], j["b"], j["m"]), ("perfect", "good", "bad", None))
        self.assertEqual((j["ap"], j["ag"], j["ab"], j["amiss"]), ("perfect", "good", "bad", None))

    def test_combo_multiplier_caps_and_resets(self):
        m = node(self.PRE + """
          const r=G.createRun({gate:1}); const out=[];
          for(let i=0;i<20;i++){ r.tap(r.notes[i].t); out.push(r.state.combo); }
          const before=r.state.combo; r.tap(r.notes[20].t+5000); // a stray strike
          console.log(JSON.stringify({mult:[0,7,8,16,24,31,32,99].map(G.multiplier), before, after:r.state.combo, out:out.slice(-1)}));""")
        self.assertEqual(m["mult"], [1, 1, 2, 3, 4, 4, 4, 4])
        self.assertEqual((m["before"], m["after"]), (20, 0))

    def test_grade_boundaries(self):
        g = node(self.PRE + "console.log(JSON.stringify([0.9,0.8999,0.75,0.7499,0.55,0.5499,0].map(G.gradeFor)));")
        self.assertEqual(g, ["S", "A", "A", "B", "B", "C", "C"])

    def test_assist_clear_opens_the_next_gate_but_is_not_a_clean_clear(self):
        s = node("""
          const fs=require('fs'), vm=require('vm'); const store={};
          const ls={getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v)}};
          const ctx={module:{exports:{}},localStorage:ls,Math,JSON,Date,Number,Object,Array,String}; vm.createContext(ctx);
          vm.runInContext(fs.readFileSync('omega-gate-trial.js','utf8'),ctx); const G=ctx.module.exports;
          const base={gate:3,grade:'B',ratio:0.6,combo:5,counts:{},strays:0};
          G.saveResult(Object.assign({},base,{score:5000,cleared:true,assist:true}));
          const a=JSON.parse(JSON.stringify(G.loadStats()['3']));
          G.saveResult(Object.assign({},base,{score:9000,cleared:true,assist:false,grade:'A'}));
          const b=JSON.parse(JSON.stringify(G.loadStats()['3']));
          G.saveResult(Object.assign({},base,{score:100,cleared:false,assist:false,grade:'C'}));
          const c=JSON.parse(JSON.stringify(G.loadStats()['3']));
          console.log(JSON.stringify({a,b,c}));""")
        self.assertEqual((s["a"]["cleared"], s["a"]["clears"]), (True, 0))      # opens the next gate, not a clean clear
        self.assertEqual((s["b"]["clears"], s["b"]["best"], s["b"]["grade"]), (1, 9000, "A"))
        self.assertEqual((s["c"]["best"], s["c"]["plays"], s["c"]["cleared"]), (9000, 3, True))  # a worse run never lowers the best

    def test_broken_storage_does_not_break_the_game(self):
        s = node("""
          const fs=require('fs'), vm=require('vm');
          const ls={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')}};
          const ctx={module:{exports:{}},localStorage:ls,Math,JSON,Date,Number,Object,Array,String}; vm.createContext(ctx);
          vm.runInContext(fs.readFileSync('omega-gate-trial.js','utf8'),ctx); const G=ctx.module.exports;
          console.log(JSON.stringify({load:G.loadStats(), saved:G.saveResult({gate:1,score:1,cleared:false,assist:false,grade:'C'})}));""")
        self.assertEqual(s["load"], {})
        self.assertFalse(s["saved"])


if __name__ == "__main__":
    unittest.main()
