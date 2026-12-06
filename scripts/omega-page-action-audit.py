#!/usr/bin/env python3
"""Deterministic page-action/task audit for the Ω platform estate.

This scanner inventories executable page controls without treating DOM
presence as proof of functionality. Every executable control is classified
only from explicit source evidence:
  GOVERNED                  explicit data-omega-task-id or capability marker
  AVAILABLE_WITHOUT_MUTATION read-only navigation/form evidence
  UNAVAILABLE              disabled control with an explicit reason
  UNMAPPED                 executable control with no governing marker

Use --write to emit config/omega-page-action-audit.json.
Use --check to validate the generated/current audit structure.
"""

import argparse
import json
import re
from collections import defaultdict
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _registered_capabilities():
    """Capability ids that exist in docs/capabilities/registry.json.

    A marker is evidence only if it names something real: an unknown id would
    otherwise turn into GOVERNED from a typo or an invented name -- the
    synthetic evidence #820 forbids.
    """
    try:
        reg = json.loads((ROOT / "docs" / "capabilities" / "registry.json").read_text(encoding="utf-8"))
        caps = reg["capabilities"] if isinstance(reg, dict) else reg
        return {c["id"] for c in caps if isinstance(c, dict) and c.get("id")}
    except (OSError, ValueError, KeyError, TypeError):
        return set()


KNOWN_CAPABILITIES = _registered_capabilities()
UNMAPPED_CEILING = 1320  # measured 2026-10-09, after the 8 upload/import controls were mapped
VALID = {"GOVERNED","AVAILABLE_WITHOUT_MUTATION","UNAVAILABLE","UNMAPPED"}
PURE_NAVIGATION_PATTERNS = (
    re.compile(r"""^\s*(?:window\.)?location\.(?:href|assign|replace)\s*=\s*['"]([^'"]+)['"]\s*;?\s*$""", re.I),
    re.compile(r"""^\s*(?:window\.)?open\s*\(\s*['"]([^'"]+)['"][^)]*\)\s*;?\s*$""", re.I),
)

def pure_navigation_target(handler):
    if not handler:
        return None
    for pattern in PURE_NAVIGATION_PATTERNS:
        match = pattern.match(handler)
        if match and match.group(1).lower().split("#", 1)[0].endswith(".html"):
            return match.group(1)
    return None

class ActionParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.actions=[]
        self._form_depth=0
        self._index=0
        self._text_targets=[]

    def _record(self, kind, attrs, reason=None):
        a=dict(attrs)
        executable = (
            kind in {"button","form","submit","file_input"} or
            "onclick" in a or "onsubmit" in a or
            (a.get("href","").lower().startswith("javascript:")) or
            a.get("download") is not None
        )
        if not executable:
            return
        self._index += 1
        task=a.get("data-omega-task-id")
        capability=a.get("data-omega-capability-id")
        disabled=("disabled" in a or a.get("aria-disabled","").lower()=="true")
        unavailable_reason=a.get("data-omega-unavailable-reason","").strip()
        navigation_target = pure_navigation_target(a.get("onclick","")) or pure_navigation_target(a.get("onsubmit",""))
        if disabled and unavailable_reason:
            state="UNAVAILABLE"
        elif task or (capability and capability in KNOWN_CAPABILITIES):
            state="GOVERNED"
        elif navigation_target:
            state="AVAILABLE_WITHOUT_MUTATION"
        elif kind in {"a"} and a.get("href","").lower().startswith("javascript:"):
            state="UNMAPPED"
        elif kind=="form" and a.get("method","get").lower()=="get" and not a.get("onsubmit"):
            state="AVAILABLE_WITHOUT_MUTATION"
        else:
            state="UNMAPPED"
        identity_keys = (
            "id", "name", "aria-label", "type", "href", "data-action", "title",
            "value", "placeholder", "accept", "role", "aria-controls", "data-tab",
            "data-filter", "data-arg", "data-i18n", "data-go-tab", "data-tier-request",
            "data-tab-action", "data-src", "data-brief-tab", "data-brief-act", "data-brief-arg",
            "data-mins", "data-name", "data-sort", "data-cat", "data-filter-agent", "data-t",
            "data-lang", "data-tx", "data-tab-open", "data-function-call", "data-nav-action",
            "data-uid", "data-passport-download", "data-omega-task-id", "data-omega-capability-id",
            "data-omega-action-id", "onclick", "form", "multiple", "download",
        )
        identity = {
            key: str(a[key]).strip()
            for key in identity_keys
            if key in a and a[key] is not None and str(a[key]).strip() != ""
        }
        action = {
            "action_id": self._index,
            "kind": kind,
            "state": state,
            "task_id": task,
            "capability_id": capability,
            "explicit_unavailable_reason": unavailable_reason or None,
            "identity": identity,
            "evidence": {
                "disabled": disabled,
                "onclick": "onclick" in a,
                "onsubmit": "onsubmit" in a,
                "javascript_href": a.get("href","").lower().startswith("javascript:"),
                "navigation_target": navigation_target,
                "download": a.get("download") is not None,
                "data_task_marker": bool(task),
                "data_capability_marker": bool(capability),
                "capability_registered": bool(capability) and capability in KNOWN_CAPABILITIES,
            },
        }
        self.actions.append(action)
        if kind in {"button", "a"}:
            self._text_targets.append({"tag": kind, "action": action, "parts": []})

    def handle_starttag(self, tag, attrs):
        t=tag.lower()
        if t=="form":
            self._form_depth += 1
            self._record("form", attrs)
        elif t=="button":
            self._record("button", attrs)
        elif t=="input":
            a=dict(attrs)
            if a.get("type","").lower() in {"submit","button","image"}:
                self._record("submit", attrs)
            elif a.get("type","").lower()=="file":
                self._record("file_input", attrs)
        elif t=="a":
            self._record("a", attrs)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_data(self, data):
        if self._text_targets and data:
            self._text_targets[-1]["parts"].append(data)

    def handle_endtag(self, tag):
        t = tag.lower()
        for index in range(len(self._text_targets) - 1, -1, -1):
            target = self._text_targets[index]
            if target["tag"] == t:
                self._text_targets.pop(index)
                label = " ".join(" ".join(target["parts"]).split())[:160]
                if label:
                    target["action"]["identity"].setdefault("text", label)
                break
        if t=="form" and self._form_depth:
            self._form_depth -= 1

def audit_html(page_id, path, text):
    parser=ActionParser()
    parser.feed(text)
    for action in parser.actions:
        action["page"]=page_id
        action["path"]=path
        if action["state"]=="GOVERNED" and not (action["task_id"] or action["capability_id"]):
            action["state"]="UNMAPPED"
    return parser.actions

def audit_estate(root=ROOT):
    rows=[]
    pages=sorted(root.glob("*.html"))
    for path in pages:
        page_id=path.stem
        rows.extend(audit_html(page_id,path.name,path.read_text(encoding="utf-8",errors="ignore")))
    counts={s:sum(1 for r in rows if r["state"]==s) for s in sorted(VALID)}
    return {
        "schema_version":1,
        "name":"Ω Page Action / Task Audit",
        "status":"SOURCE_EVIDENCE_ONLY",
        "page_count":len(pages),
        "action_count":len(rows),
        "counts":counts,
        "actions":rows,
        "truth_boundary":"DOM presence does not prove functionality, authorization, truth, production deployment or successful execution.",
        "unmapped_rule":"UNMAPPED actions require an explicit governed task/capability mapping or an explicit unavailable state before production-complete classification.",
        "navigation_rule":"Pure local HTML navigation proven directly by onclick/onsubmit source is AVAILABLE_WITHOUT_MUTATION; opaque or mutating handlers remain UNMAPPED.",
    }

def _identity_compatible(left, right):
    """Compare shared stable DOM identity without collapsing sibling controls.

    A shared DOM id or explicit omega action id is authoritative. Otherwise,
    compare every shared source attribute, including text, so controls with
    the same handler/type but different arguments or labels remain distinct.
    Text-only matches are ambiguous when both controls also expose different
    semantic attributes.
    """
    left_identity = left.get("identity")
    right_identity = right.get("identity")
    if not isinstance(left_identity, dict) or not isinstance(right_identity, dict):
        return False
    if not left_identity or not right_identity:
        return False
    for key in ("id", "data-omega-action-id"):
        if key in left_identity and key in right_identity:
            return str(left_identity[key]) == str(right_identity[key])
    shared = set(left_identity).intersection(right_identity)
    if not shared:
        return False
    if (
        shared == {"text"}
        and any(key != "text" for key in left_identity)
        and any(key != "text" for key in right_identity)
    ):
        return False
    return all(
        str(left_identity[key]) == str(right_identity[key]) for key in shared
    )


def _identity_is_unique(items, target):
    if not isinstance(target.get("identity"), dict) or not target["identity"]:
        return False
    return sum(1 for item in items if _identity_compatible(target, item)) == 1


def _legacy_action_key(page, item):
    return (
        page,
        item.get("action_id"),
        item.get("kind"),
        item.get("task_id"),
        item.get("capability_id"),
    )

def unmapped_page_delta(current, baseline):
    """Return newly unmapped controls, including same-count replacements.

    Identity matching is per control, not all-or-nothing per page. Unique
    identities detect replacements and survive source-order changes. Matching
    compares attributes shared by the reviewed baseline and current source, so
    richer newly captured text does not invalidate an older id-only baseline.
    Ambiguous or absent identities fall back to the legacy source-order key.
    """
    baseline_actions = (baseline or {}).get("actions", [])
    current_actions = (current or {}).get("actions", [])
    baseline_by_page = defaultdict(list)
    current_by_page = defaultdict(list)
    for item in baseline_actions:
        if item.get("state") == "UNMAPPED":
            page = item.get("page") or item.get("path") or "<unknown>"
            baseline_by_page[page].append(item)
    for item in current_actions:
        if item.get("state") == "UNMAPPED":
            page = item.get("page") or item.get("path") or "<unknown>"
            current_by_page[page].append(item)

    rows = []
    for page, current_unmapped in current_by_page.items():
        baseline_unmapped = baseline_by_page.get(page, [])
        baseline_by_legacy = defaultdict(list)
        for item in baseline_unmapped:
            baseline_by_legacy[_legacy_action_key(page, item)].append(item)

        for action in current_unmapped:
            matching_baselines = [
                item for item in baseline_unmapped
                if _identity_compatible(item, action)
            ]
            if (
                len(matching_baselines) == 1
                and _identity_is_unique(current_unmapped, action)
            ):
                # Unique stable identity; source-order movement is harmless.
                continue

            legacy_matches = baseline_by_legacy.get(_legacy_action_key(page, action), [])
            if len(legacy_matches) == 1:
                baseline_action = legacy_matches[0]
                baseline_identity_is_unique = _identity_is_unique(
                    baseline_unmapped, baseline_action
                )
                current_identity_is_unique = _identity_is_unique(
                    current_unmapped, action
                )
                if baseline_identity_is_unique and current_identity_is_unique:
                    if not _identity_compatible(baseline_action, action):
                        # Same source slot, two unique but different identities.
                        pass
                    else:
                        continue
                else:
                    # Legacy or ambiguous baseline: preserve positional matching.
                    continue

            rows.append({
                "page": page,
                "baseline_unmapped": len(baseline_unmapped),
                "current_unmapped": len(current_unmapped),
                "delta": 1,
                "actions": [{
                    "action_id": action.get("action_id"),
                    "kind": action.get("kind"),
                    "path": action.get("path"),
                    "identity": action.get("identity", {}),
                    "evidence": action.get("evidence", {}),
                }],
            })
    return rows

def validate(data):
    required={"schema_version","name","status","page_count","action_count","counts","actions"}
    missing=required-set(data)
    if missing:
        raise SystemExit("missing audit fields: "+", ".join(sorted(missing)))
    if data["status"]!="SOURCE_EVIDENCE_ONLY":
        raise SystemExit("invalid audit status")
    if data["action_count"]!=len(data["actions"]):
        raise SystemExit("action_count mismatch")
    if sum(data["counts"].values())!=data["action_count"]:
        raise SystemExit("state counts mismatch")
    if any(a["state"] not in VALID for a in data["actions"]):
        raise SystemExit("invalid action state")
    unmapped_by_page = defaultdict(list)
    for action in data["actions"]:
        if action.get("state") == "UNMAPPED":
            page = action.get("page") or action.get("path") or "<unknown>"
            unmapped_by_page[page].append(action)
    for page, actions in unmapped_by_page.items():
        for action in actions:
            identity = action.get("identity")
            if not identity:
                raise SystemExit(
                    f"{page}: UNMAPPED control {action.get('action_id')} lacks stable DOM identity"
                )
            if not any(key != "text" for key in identity):
                raise SystemExit(
                    f"{page}: UNMAPPED control {action.get('action_id')} has text-only identity; add a stable DOM attribute"
                )
            if not _identity_is_unique(actions, action):
                raise SystemExit(
                    f"{page}: UNMAPPED control {action.get('action_id')} has ambiguous DOM identity"
                )
    return 0

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--write",action="store_true",help="write config/omega-page-action-audit.json")
    ap.add_argument("--check",action="store_true",help="validate generated/current audit structure")
    args=ap.parse_args()
    data=audit_estate()
    validate(data)
    if args.check:
        # Compare the current source inventory to the reviewed snapshot on
        # every CI run. The absolute ceiling remains an independent safeguard.
        n = data["counts"].get("UNMAPPED", 0)
        snapshot_path = ROOT / "config" / "omega-page-action-audit.json"
        try:
            snapshot = json.loads(snapshot_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            snapshot = {}
        deltas = unmapped_page_delta(data, snapshot)
        if deltas:
            print("UNMAPPED_ACTION_DIAGNOSTICS_BEGIN")
            for row in deltas:
                print(
                    f"PAGE={row['page']} baseline_unmapped={row['baseline_unmapped']} "
                    f"current_unmapped={row['current_unmapped']} new_control_count=+{row['delta']}"
                )
                for action in row["actions"]:
                    evidence = action["evidence"]
                    print(
                        f"  CONTROL path={action['path']} action_id={action['action_id']} "
                        f"kind={action['kind']} identity={action['identity']} "
                        f"onclick={evidence.get('onclick', False)} "
                        f"onsubmit={evidence.get('onsubmit', False)} "
                        f"javascript_href={evidence.get('javascript_href', False)} "
                        f"download={evidence.get('download', False)}"
                    )
            print("UNMAPPED_ACTION_DIAGNOSTICS_END")
            raise SystemExit(
                f"{len(deltas)} new or changed UNMAPPED executable control(s): "
                "map each control with data-omega-task-id, a registered "
                "data-omega-capability-id, or disabled + data-omega-unavailable-reason"
            )
        if n > UNMAPPED_CEILING:
            raise SystemExit(f"UNMAPPED actions total {n} exceeds ceiling {UNMAPPED_CEILING}")
    if args.write:
        out=ROOT/"config"/"omega-page-action-audit.json"
        out.write_text(json.dumps(data,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
        print(f"WROTE {out}")
    else:
        print(json.dumps({k:data[k] for k in ("page_count","action_count","counts")},ensure_ascii=False))
    return 0

if __name__=="__main__":
    raise SystemExit(main())
