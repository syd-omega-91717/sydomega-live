#!/usr/bin/env python3
"""Ratchet the hand-rolled authority formula and hold every copy to the canon's constants.

WHY THIS EXISTS

AUTH = sqrt(A^3 + B^3 + C^3) x phi / e is the platform's rank. It was written out by hand in ~30 pages and modules
(CLAUDE.md 8.1 class 8: divergent copies of one canonical thing). Rewriting all of them at once is a bigger risk than
the duplication: OmegaCanon loads asynchronously and several copies run before it exists. So this gate does the two
things that stop the drift without touching behaviour:

  1. CONSTANTS. Every literal that looks like phi (1.618...), e (2.718...) or the apex (27.83...) must equal the canon's
     value in omega-canon.json (`structure.authority_phi`, `authority_e`, `authority_apex`) at the canon's precision
     (the apex may also be written 27.8367). A copy with a typo'd constant would rank members wrongly and no test
     would notice.
  2. NO NEW COPIES. The count of hand-rolled formula sites per file may only go down. New code calls
     `OmegaCanon.authorityOf(a, b, c)` (omega-canon.js), the one implementation.

Baseline: config/authority-formula-baseline.json. `--update` rewrites it (only ever lowers; refuses to raise).

Usage:
  python3 scripts/authority-formula-ratchet.py            # gate: exit 1 on a new copy or a wrong constant
  python3 scripts/authority-formula-ratchet.py --update   # lower the baseline after removing copies
  python3 scripts/authority-formula-ratchet.py --root DIR # scan another tree (used by the self-test)
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SKIP_TOP = {"vendor", "public", "docs", "scripts", "node_modules", "supabase", "i18n", "tests", "core", ".git", ".claude", "config"}

# sqrt( pow(x,3) + pow(y,3) + pow(z,3) ) -- the formula's core, however the operands are spelled
OWNER = "omega-canon.js"   # the one implementation (authorityOf) and its apex guard live here
FORMULA = re.compile(r"Math\.sqrt\(\s*Math\.pow\([^()]*(?:\([^()]*\)[^()]*)*,\s*3\)\s*\+\s*Math\.pow\(", re.S)
PHI_LIT = re.compile(r"(?<![\d.])1\.618\d*(?![\d])")
E_LIT = re.compile(r"(?<![\d.])2\.718\d*(?![\d])")
APEX_LIT = re.compile(r"(?<![\d.])27\.83\d*(?![\d])")


def files(root):
    for p in sorted(root.iterdir()):
        if p.is_dir() or p.suffix not in (".js", ".html") or p.name == OWNER:
            continue
        yield p


def scan(root, canon):
    phi, e, apex = (str(canon[k]) for k in ("authority_phi", "authority_e", "authority_apex"))
    counts, bad = {}, []
    for p in files(root):
        text = p.read_text(encoding="utf-8", errors="replace")
        n = len(FORMULA.findall(text))
        if n:
            counts[p.name] = n
        for rx, want, label in ((PHI_LIT, {phi}, "phi"), (E_LIT, {e}, "e"), (APEX_LIT, {apex, "27.8367"}, "apex")):
            for m in rx.finditer(text):
                if m.group(0) not in want:
                    line = text.count("\n", 0, m.start()) + 1
                    src = text.splitlines()[line - 1]
                    # a rounded figure in prose or an unrelated exponent is fine; flag a high-precision literal that
                    # differs from the canon by more than the canon's own precision (a typo'd constant), or any
                    # literal on a line that does the formula's own arithmetic (Math.sqrt / Math.pow)
                    precise = len(m.group(0).split(".")[1]) >= 7
                    if precise and any(abs(float(m.group(0)) - float(w)) < 1e-9 for w in want):
                        continue   # more digits of the same constant (sigma.html)
                    if not precise and not re.search(r"Math\.(sqrt|pow)", src):
                        continue
                    bad.append(f"{p.name}:{line}: {label} written {m.group(0)}, canon says {' or '.join(sorted(want))}")
    return counts, bad


def main(argv):
    if "-h" in argv or "--help" in argv:
        print(__doc__)
        return 0
    root = HERE
    if "--root" in argv:
        root = Path(argv[argv.index("--root") + 1]).resolve()
    canon_path = root / "omega-canon.json"
    canon = json.loads(canon_path.read_text(encoding="utf-8"))["structure"]
    base_path = root / "config" / "authority-formula-baseline.json"
    base = json.loads(base_path.read_text(encoding="utf-8")) if base_path.exists() else {}
    counts, bad = scan(root, canon)

    rose = [f"{f}: {n} hand-rolled formula site(s), baseline {base.get(f, 0)}" for f, n in sorted(counts.items()) if n > base.get(f, 0)]
    fell = [f for f in base if counts.get(f, 0) < base[f]]

    if "--update" in argv:
        if (rose and base_path.exists()) or bad:
            print("refusing to update: " + "; ".join(rose + bad))
            return 1
        base_path.parent.mkdir(exist_ok=True)
        base_path.write_text(json.dumps(dict(sorted(counts.items())), indent=2) + "\n", encoding="utf-8")
        print(f"baseline written: {sum(counts.values())} sites in {len(counts)} files")
        return 0

    for line in bad + rose:
        print("FAIL " + line)
    if fell:
        print("note: below baseline in " + ", ".join(sorted(fell)) + " (run --update)")
    if bad or rose:
        print("Use OmegaCanon.authorityOf(a, b, c) instead of writing the formula out, and write phi/e/apex exactly as omega-canon.json does.")
        return 1
    print(f"AUTHORITY FORMULA RATCHET PASSED: {sum(counts.values())} legacy sites in {len(counts)} files, none above baseline; constants match the canon")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
