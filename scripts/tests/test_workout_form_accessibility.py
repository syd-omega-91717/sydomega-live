"""Accessible-name contracts for dynamically generated workout controls."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
HTML = (ROOT / "workout.html").read_text(encoding="utf-8")


class WorkoutDynamicControlAccessibility(unittest.TestCase):
    def test_exercise_name_and_notes_controls_are_named(self):
        self.assertIn('class="exer-name-input" type="text" list="exercise-datalist" aria-label="Exercise name"', HTML)
        self.assertIn('class="exer-notes" type="text" aria-label="Exercise notes"', HTML)

    def test_each_set_entry_control_has_a_distinct_accessible_name(self):
        for label in ("Weight in kilograms", "Repetitions", "Reps in reserve", "Set completed"):
            self.assertIn('aria-label="' + label + '"', HTML)

    def test_generated_controls_remain_native_inputs(self):
        self.assertIn('class="set-input" type="number"', HTML)
        self.assertIn('class="set-done" type="checkbox"', HTML)


if __name__ == "__main__":
    unittest.main()
