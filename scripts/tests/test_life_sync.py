"""Mood, sleep and water entries reach the account as they are logged. One mapping serves that and the Import
button, so an entry has the same client_ref either way and cannot be counted twice."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def text(name):
    return (ROOT / name).read_text(encoding="utf-8")


class LifeSyncTest(unittest.TestCase):
    @unittest.skipUnless(shutil.which('node'), 'node not installed')
    def test_rows(self):
        cases = [['water', {'id': 7, 'ts': '2026-03-02T12:00:00', 'ml': 250}], ['sleep', {'date': '2026-03-02', 'hours': 7.5}],
                 ['mood', {'id': 9, 'ts': '2026-03-02T12:00:00'}], ['body', {'id': 1}]]
        code = 'const s=require(%s);process.stdout.write(JSON.stringify(%s.map(c=>s.row(c[0],c[1]))))' % (
            json.dumps(str(ROOT / 'omega-life-sync.js')), json.dumps(cases))
        water, sleep, mood, other = json.loads(subprocess.run(['node', '-e', code], capture_output=True, text=True,
                                                              check=True, stdin=subprocess.DEVNULL).stdout)
        self.assertEqual((water['client_ref'], water['day'], water['value']), ('water:7', '2026-03-02', 250))
        self.assertEqual(sleep['client_ref'], 'sleep:2026-03-02')
        self.assertEqual((mood, other), (None, None))

    def test_each_tracker_saves_and_removes(self):
        for page, kind in (('mood.html', 'mood'), ('sleep.html', 'sleep'), ('water.html', 'water')):
            html = text(page)
            for piece in ('src="/omega-life-sync.js"', "OmegaLifeSync.save('%s'" % kind, "OmegaLifeSync.remove('%s'" % kind,
                          'data-life-sync-status'):
                self.assertIn(piece, html, (page, piece))

    def test_nutrition_shows_water_and_does_not_log_it(self):
        html = text('nutrition.html')
        self.assertNotIn('OmegaLifeSync', html)
        self.assertNotIn('water-cup', html)
        self.assertIn('href="/water.html"', html)

    def test_older_browser_entries_are_never_sent_by_themselves(self):
        js = text('omega-life-sync.js')
        self.assertNotIn('localStorage', js)


if __name__ == '__main__':
    unittest.main()
