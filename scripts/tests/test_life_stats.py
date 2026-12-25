"""omega-life-stats.js turns the daily log into figures. A day with no entry is
unknown, never zero, and nothing is claimed below its minimum number of days."""
import json
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
KINDS = [{'k': 'mood', 'label': 'MOOD', 'unit': '/10', 'agg': 'avg'},
         {'k': 'sleep', 'label': 'SLEEP', 'unit': 'h', 'agg': 'last'},
         {'k': 'water', 'label': 'WATER', 'unit': 'ml', 'agg': 'sum'},
         {'k': 'workout', 'label': 'TRAINING', 'unit': 'sessions', 'agg': 'sum'}]


def compute(rows, today='2026-03-30'):
    code = ('const s=require(%s);process.stdout.write(JSON.stringify(s.compute(%s,%s,%s)))'
            % (json.dumps(str(ROOT / 'omega-life-stats.js')), json.dumps(rows), json.dumps(KINDS), json.dumps(today)))
    return json.loads(subprocess.run(['node', '-e', code], capture_output=True, text=True, check=True).stdout)


def row(kind, day, value, at=''):
    return {'kind': kind, 'day': '2026-03-%02d' % day, 'value': value, 'created_at': at}


@unittest.skipUnless(shutil.which('node'), 'node not installed')
class LifeStatsTest(unittest.TestCase):
    def test_no_rows_claims_nothing(self):
        out = compute([])
        self.assertEqual((out['days'], out['kinds'], out['patterns']), (0, [], []))

    def test_average_needs_three_days_and_ignores_missing_ones(self):
        self.assertIsNone(compute([row('mood', 30, 8), row('mood', 29, 6)])['kinds'][0]['week'])
        kind = compute([row('mood', 30, 8), row('mood', 28, 6), row('mood', 26, 4)])['kinds'][0]
        self.assertEqual((kind['week'], kind['logged'], kind['delta']), (6, 3, None))

    def test_each_kind_combines_a_day_by_its_own_rule(self):
        rows = [row('water', d, 250, 'a') for d in (28, 29, 30)] + [row('water', d, 750, 'b') for d in (28, 29, 30)]
        rows += [row('sleep', d, 5, 'a') for d in (28, 29, 30)] + [row('sleep', d, 8, 'b') for d in (28, 29, 30)]
        by = {k['k']: k for k in compute(rows)['kinds']}
        self.assertEqual((by['water']['week'], by['sleep']['week']), (1000, 8))

    def test_change_compares_the_two_weeks(self):
        rows = [row('mood', d, 8) for d in (28, 29, 30)] + [row('mood', d, 5) for d in (19, 20, 21)]
        self.assertEqual(compute(rows)['kinds'][0]['delta'], 3)

    def test_pattern_needs_five_days_on_each_side(self):
        rows = []
        for d in range(1, 10):
            rows += [row('mood', d, 8 if d <= 5 else 4), row('sleep', d, 8 if d <= 5 else 5)]
        sleep = compute(rows)['patterns'][0]
        self.assertEqual((sleep['na'], sleep['nb'], sleep['ready']), (5, 4, False))
        sleep = compute(rows + [row('mood', 10, 4), row('sleep', 10, 5)])['patterns'][0]
        self.assertEqual((sleep['a'], sleep['b'], sleep['ready']), (8, 4, True))


if __name__ == '__main__':
    unittest.main()
