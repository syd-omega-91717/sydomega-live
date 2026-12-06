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

INLINE_SCRIPT_RE = re.compile(r"<script\b([^>]*)>(.*?)</script\s*>", re.I | re.S)
NON_MUTATING_FORBIDDEN = re.compile(
    r"\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|supabase|localStorage|sessionStorage|"
    r"indexedDB|navigator|location|history|window|globalThis|sendBeacon|postMessage|"
    r"dispatchEvent|addEventListener|removeEventListener|requestAnimationFrame|setTimeout|"
    r"setInterval|crypto|serviceWorker|Blob|createObjectURL|clipboard|print|submit|download|"
    r"click|innerHTML|outerHTML|insertAdjacentHTML|appendChild|removeChild|replaceChildren|cookie)\b",
    re.I,
)
NON_MUTATING_CALLS = {
    "if", "for", "while", "switch", "catch", "function", "typeof", "return", "new",
    "throw", "else", "querySelector", "querySelectorAll", "getElementById",
    "getElementsByClassName", "getElementsByTagName", "forEach", "add", "remove",
    "toggle", "contains", "setAttribute", "removeAttribute", "focus", "scrollIntoView",
    "closest", "matches", "getAttribute", "hasAttribute", "trim", "toLowerCase",
    "toUpperCase", "includes", "indexOf", "startsWith", "endsWith", "split", "join",
    "map", "filter", "find", "some", "every",
}
NON_MUTATING_DOM_EVIDENCE = re.compile(
    r"\b(?:classList|className|setAttribute|removeAttribute|tabIndex|hidden|style|focus|scrollIntoView)\b"
)
SAFE_ARIA_ATTRIBUTES = {"role", "tabindex", "aria-label", "aria-selected", "aria-expanded",
                        "aria-controls", "aria-hidden", "aria-pressed", "aria-current",
                        "aria-describedby", "aria-labelledby", "aria-haspopup"}


def _mask_js_non_code(source):
    """Blank JS strings/comments while preserving offsets and line breaks."""
    chars = list(source)
    i = 0
    while i < len(source):
        if source.startswith("//", i) or source.startswith("<!--", i):
            end = source.find("\n", i)
            end = len(source) if end < 0 else end
            for pos in range(i, end):
                chars[pos] = " "
            i = end
            continue
        if source.startswith("/*", i):
            end = source.find("*/", i + 2)
            end = len(source) if end < 0 else end + 2
            for pos in range(i, end):
                if source[pos] not in "\r\n":
                    chars[pos] = " "
            i = end
            continue
        if source[i] in {"'", '"', chr(96)}:
            quote = source[i]
            chars[i] = " "
            i += 1
            while i < len(source):
                char = source[i]
                if char in "\r\n":
                    i += 1
                    continue
                if char == "\\":
                    chars[i] = " "
                    if i + 1 < len(source):
                        if source[i + 1] not in "\r\n":
                            chars[i + 1] = " "
                        i += 2
                    else:
                        i += 1
                    continue
                chars[i] = " "
                i += 1
                if char == quote:
                    break
            continue
        i += 1
    return "".join(chars)



def _mask_js_comments_and_templates(source):
    """Mask comments and template literals while preserving quoted selector/event strings."""
    chars = list(source)
    i = 0
    while i < len(source):
        if source.startswith("//", i) or source.startswith("<!--", i):
            end = source.find("\n", i)
            end = len(source) if end < 0 else end
            for pos in range(i, end):
                chars[pos] = " "
            i = end
            continue
        if source.startswith("/*", i):
            end = source.find("*/", i + 2)
            end = len(source) if end < 0 else end + 2
            for pos in range(i, end):
                if source[pos] not in "\r\n":
                    chars[pos] = " "
            i = end
            continue
        if source[i] in {"'", '"'}:
            quote = source[i]
            i += 1
            while i < len(source):
                if source[i] == "\\":
                    i += 2
                    continue
                if source[i] == quote:
                    i += 1
                    break
                i += 1
            continue
        if source[i] == chr(96):
            start = i
            i += 1
            while i < len(source):
                if source[i] == "\\":
                    i += 2
                    continue
                if source[i] == chr(96):
                    i += 1
                    break
                i += 1
            for pos in range(start, min(i, len(source))):
                if source[pos] not in "\r\n":
                    chars[pos] = " "
            continue
        i += 1
    return "".join(chars)


def _inline_script_bodies(source, include_modules=False):
    allowed_types = {"text/javascript", "application/javascript"}
    if include_modules:
        allowed_types.add("module")
    for attrs, body in INLINE_SCRIPT_RE.findall(source or ""):
        if re.search(r"\bsrc\s*=", attrs, re.I):
            continue
        type_match = re.search(
            r"\btype\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|([^\s>]+))",
            attrs,
            re.I,
        )
        if type_match:
            script_type = next(value for value in type_match.groups() if value is not None).strip().lower()
            if script_type not in allowed_types:
                continue
        yield body


def _classic_inline_script_bodies(source):
    return _inline_script_bodies(source, include_modules=False)


def _top_level_function_body(script, name):
    masked = _mask_js_non_code(script)
    declaration = re.compile(r"\bfunction\s+" + re.escape(name) + r"\s*\([^)]*\)\s*\{")
    candidates = []
    for match in declaration.finditer(masked):
        depth = 0
        valid = True
        for char in masked[:match.start()]:
            if char == "{":
                depth += 1
            elif char == "}":
                depth -= 1
                if depth < 0:
                    valid = False
                    break
        if valid and depth == 0:
            candidates.append(match)
    if len(candidates) != 1:
        return None
    opening = candidates[0].end() - 1
    depth = 0
    for pos in range(opening, len(masked)):
        if masked[pos] == "{":
            depth += 1
        elif masked[pos] == "}":
            depth -= 1
            if depth == 0:
                return script[opening + 1:pos]
    return None



def _template_substitutions_are_pure(source):
    """Allow simple value interpolation, but never hide calls or writes in templates."""
    i = 0
    while i < len(source):
        if source[i] != chr(96):
            i += 1
            continue
        tag_prefix = source[:i].rstrip()
        tag = re.search(r"([A-Za-z_$][A-Za-z0-9_$]*)$", tag_prefix)
        if tag and tag.group(1) not in {"return", "yield", "throw", "case", "typeof", "void", "new", "await", "else"}:
            return False
        i += 1
        while i < len(source):
            if source[i] == "\\":
                i += 2
                continue
            if source[i] == chr(96):
                i += 1
                break
            if source.startswith(chr(36) + "{", i):
                start = i + 2
                depth = 1
                j = start
                while j < len(source):
                    if source[j] == "\\":
                        j += 2
                        continue
                    if source[j] == "{":
                        depth += 1
                    elif source[j] == "}":
                        depth -= 1
                        if depth == 0:
                            break
                    j += 1
                if depth != 0:
                    return False
                expression = source[start:j]
                if chr(96) in expression:
                    return False
                masked_expression = _mask_js_non_code(expression)
                if NON_MUTATING_FORBIDDEN.search(masked_expression):
                    return False
                if re.search(r"\b[A-Za-z_$][A-Za-z0-9_$]*\s*\(", masked_expression):
                    return False
                if re.search(r"(?<![=!<>])=(?!=|>)", masked_expression):
                    return False
                if re.search(r"\+\+|--|\bnew\b", masked_expression):
                    return False
                if re.search(r"\.\s*(?:add|remove|toggle|setAttribute|removeAttribute)\s*\(", masked_expression, re.I):
                    return False
                i = j + 1
                continue
            i += 1
        else:
            return False
    return True


def _dom_only_function_body(body, allowed_custom=None, require_dom=True, context=None):
    """Accept only a narrow, same-page DOM view update with no side effects."""
    allowed_custom = set(allowed_custom or ())
    if not _template_substitutions_are_pure(body):
        return False
    masked = _mask_js_non_code(body)
    if not masked.strip() or "/" in masked:
        return False
    if NON_MUTATING_FORBIDDEN.search(masked):
        return False
    if re.search(r"\btextContent\s*=", masked):
        return False
    if require_dom and not NON_MUTATING_DOM_EVIDENCE.search(masked):
        return False
    calls = re.findall(r"\b([A-Za-z_$][A-Za-z0-9_$]*)\s*\(", masked)
    if any(name not in NON_MUTATING_CALLS and name not in allowed_custom for name in calls):
        return False
    # add/remove/toggle are safe only when called on DOMTokenList.classList.
    mutator_calls = re.findall(r"\.\s*(add|remove|toggle)\s*\(", masked, re.I)
    class_list_mutators = re.findall(r"\.\s*classList\s*\.\s*(add|remove|toggle)\s*\(", masked, re.I)
    if len(mutator_calls) != len(class_list_mutators):
        return False
    # Attribute writes must target a selected DOM node, not an arbitrary state object.
    context_masked = _mask_js_non_code(context if context is not None else body)
    dom_variables = set(re.findall(
        r"\b(?:var|let|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*document\s*\.\s*"
        r"(?:getElementById|querySelector|querySelectorAll|getElementsByClassName|getElementsByTagName)\s*\(",
        context_masked,
    ))
    dom_variables.update(re.findall(
        r"document\s*\.\s*(?:querySelectorAll|getElementsByClassName|getElementsByTagName)\s*"
        r"\([^()]*\)\s*\.forEach\s*\(\s*function\s*\(\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*\)",
        context_masked,
    ))
    dom_variables.update(re.findall(
        r"document\s*\.\s*(?:querySelectorAll|getElementsByClassName|getElementsByTagName)\s*"
        r"\([^()]*\)\s*\.forEach\s*\(\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*=>",
        context_masked,
    ))
    for method in ("setAttribute", "removeAttribute"):
        count = len(re.findall(r"\b" + method + r"\s*\(", masked, re.I))
        receiver_pattern = (
            r"((?:document\s*\.\s*(?:getElementById|querySelector)\s*\([^()]*\))"
            r"|[A-Za-z_$][A-Za-z0-9_$]*)\s*\.\s*" + method + r"\s*\("
        )
        receivers = [re.sub(r"\s+", "", m.group(1)) for m in re.finditer(receiver_pattern, masked, re.I)]
        if count != len(receivers):
            return False
        if any(not receiver.startswith("document.") and receiver not in dom_variables for receiver in receivers):
            return False
    set_calls = len(re.findall(r"\bsetAttribute\s*\(", masked, re.I))
    set_attributes = re.findall(r"\bsetAttribute\s*\(\s*['\"]([^'\"]+)['\"]", body, re.I)
    if set_calls != len(set_attributes) or any(
        attribute.lower() not in SAFE_ARIA_ATTRIBUTES for attribute in set_attributes
    ):
        return False
    remove_calls = len(re.findall(r"\bremoveAttribute\s*\(", masked, re.I))
    remove_attributes = re.findall(r"\bremoveAttribute\s*\(\s*['\"]([^'\"]+)['\"]", body, re.I)
    if remove_calls != len(remove_attributes) or any(
        attribute.lower() not in SAFE_ARIA_ATTRIBUTES for attribute in remove_attributes
    ):
        return False
    safe_style_properties = {
        "display", "visibility", "opacity", "transform", "transition", "height",
        "maxHeight", "width", "overflow", "pointerEvents",
    }
    if re.search(r"\.style\s*\[", masked):
        return False
    for prop in re.findall(r"\.style\.([A-Za-z_$][A-Za-z0-9_$]*)\s*=", body):
        if prop not in safe_style_properties:
            return False
    if re.search(r"\.style\s*\.\s*setProperty\s*\(", masked):
        return False
    return True




def _selector_matches_action(selector, tag, attrs):
    for candidate in selector.split(","):
        candidate = candidate.strip()
        if not candidate or any(token in candidate for token in (" ", ">", "+", "~", ":", "*")):
            continue
        tag_match = re.match(r"^([A-Za-z][A-Za-z0-9-]*)", candidate)
        if tag_match and tag_match.group(1).lower() != tag.lower():
            continue
        classes = re.findall(r"\.([A-Za-z0-9_-]+)", candidate)
        if any(value not in attrs.get("class", "").split() for value in classes):
            continue
        ids = re.findall(r"#([A-Za-z0-9_-]+)", candidate)
        if any(attrs.get("id") != value for value in ids):
            continue
        attr_matches = list(re.finditer(
            r"\[([A-Za-z_:][A-Za-z0-9_:.-]*)(?:\s*=\s*(?:'([^']*)'|\"([^\"]*)\"|([^\]\s]+)))?\]",
            candidate,
        ))
        valid = True
        for match in attr_matches:
            name = match.group(1).lower()
            expected = next((value for value in match.groups()[1:] if value is not None), None)
            if name not in attrs or (expected is not None and attrs.get(name) != expected):
                valid = False
                break
        if not valid:
            continue
        remainder = re.sub(r"^([A-Za-z][A-Za-z0-9-]*)", "", candidate)
        remainder = re.sub(r"\.[A-Za-z0-9_-]+|#[A-Za-z0-9_-]+", "", remainder)
        remainder = re.sub(
            r"\[[A-Za-z_:][A-Za-z0-9_:.-]*(?:\s*=\s*(?:'[^']*'|\"[^\"]*\"|[^\]\s]+))?\]",
            "",
            remainder,
        )
        if remainder:
            continue
        if classes or ids or attr_matches:
            return True
    return False


def _extract_braced_body(source, masked, opening):
    depth = 0
    for pos in range(opening, len(masked)):
        if masked[pos] == "{":
            depth += 1
        elif masked[pos] == "}":
            depth -= 1
            if depth == 0:
                return source[opening + 1:pos]
    return None


def _dom_only_callback_body(body, script):
    masked = _mask_js_non_code(body)
    if not _template_substitutions_are_pure(body):
        return False
    if not masked.strip() or "/" in masked or NON_MUTATING_FORBIDDEN.search(masked):
        return False
    if re.search(r"\btextContent\s*=", masked):
        return False
    calls = re.findall(r"\b([A-Za-z_$][A-Za-z0-9_$]*)\s*\(", masked)
    custom = {name for name in calls if name not in NON_MUTATING_CALLS}
    for name in custom:
        matches = list(re.finditer(r"\b" + re.escape(name) + r"\s*\(([^()]*)\)", masked))
        if not matches:
            return False
        for match in matches:
            arguments = match.group(1)
            if re.search(r"[;{}=<>]", arguments) or NON_MUTATING_FORBIDDEN.search(arguments):
                return False
        helper = _top_level_function_body(script, name)
        if helper is None or not _dom_only_function_body(helper, context=script):
            return False
    return _dom_only_function_body(
        body,
        allowed_custom=custom,
        require_dom=not custom or bool(NON_MUTATING_DOM_EVIDENCE.search(masked)),
        context=script,
    )


def proven_delegated_click_handler(tag, attrs, source):
    """Prove a data-tab control has a same-page, DOM-only delegated click listener."""
    tab_attribute = next((name for name in ("data-tab", "data-tab-action") if attrs.get(name)), None)
    if not tab_attribute:
        return None
    item_name = r"([A-Za-z_$][A-Za-z0-9_$]*)"
    pattern = re.compile(
        r"\b[A-Za-z_$][A-Za-z0-9_$]*\s*\.\s*querySelectorAll\s*"
        r"\(\s*['\"]([^'\"]+)['\"]\s*\)\s*\.forEach\s*"
        r"\(\s*function\s*\(\s*" + item_name + r"\s*\)\s*\{\s*"
        r"\2\s*\.\s*addEventListener\s*\(\s*['\"]click['\"]\s*,\s*"
        r"function\s*\([^)]*\)\s*\{",
        re.I,
    )
    for script in _inline_script_bodies(source, include_modules=True):
        # Keep quoted selectors and event names for the narrow pattern, but
        # remove comments/templates; the extracted callback is still proven
        # against the fully masked executable source below.
        pattern_source = _mask_js_comments_and_templates(script)
        masked = _mask_js_non_code(script)
        for match in pattern.finditer(pattern_source):
            selector, item = match.group(1), match.group(2)
            if not _selector_matches_action(selector, tag, attrs):
                continue
            body = _extract_braced_body(script, masked, match.end() - 1)
            if body is None:
                continue
            data_read = re.compile(
                r"\b" + re.escape(item) +
                r"\s*(?:\.\s*dataset\s*\.\s*tab(?:Action)?|"
                r"\.\s*getAttribute\s*\(\s*['\"]data-tab(?:-action)?['\"]\s*\))",
                re.I,
            )
            if not data_read.search(body):
                continue
            if _dom_only_callback_body(body, script):
                calls = re.findall(r"\b([A-Za-z_$][A-Za-z0-9_$]*)\s*\(", _mask_js_non_code(body))
                custom = sorted({name for name in calls if name not in NON_MUTATING_CALLS})
                return "delegated:" + ("+".join(custom) if custom else "DOM_ONLY_CLICK")
    return None


def proven_non_mutating_handler(handler, source):
    """Return a handler name only when its arguments and inline function body are provably DOM-only."""
    if not handler or ";" in handler.rstrip().rstrip(";"):
        return None
    call = re.fullmatch(
        r"\s*(?:window\.)?([A-Za-z_$][A-Za-z0-9_$]*)\s*\((.*)\)\s*;?\s*",
        handler,
        re.S,
    )
    if not call:
        return None
    name, arguments = call.groups()
    masked_arguments = _mask_js_non_code(arguments)
    if re.search(r"[(){};=<>]", masked_arguments):
        return None
    if NON_MUTATING_FORBIDDEN.search(masked_arguments):
        return None
    candidates = [
        (script, body) for script in _classic_inline_script_bodies(source)
        if (body := _top_level_function_body(script, name)) is not None
    ]
    if len(candidates) != 1:
        return None
    script, body = candidates[0]
    return name if _dom_only_function_body(body, context=script) else None


def pure_navigation_target(handler):
    if not handler:
        return None
    for pattern in PURE_NAVIGATION_PATTERNS:
        match = pattern.match(handler)
        if match and match.group(1).lower().split("#", 1)[0].endswith(".html"):
            return match.group(1)
    return None

class ActionParser(HTMLParser):
    def __init__(self, source=""):
        super().__init__(convert_charrefs=True)
        self.source = source or ""
        self.actions=[]
        self._form_depth=0
        self._index=0
        self._text_targets=[]

    def _record(self, kind, attrs, reason=None, tag=None):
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
        button_type = a.get("type", "").lower()
        safe_click = (
            kind in {"button", "submit"}
            and (
                button_type == "button"
                or (self._form_depth == 0 and not a.get("form"))
            )
        )
        non_mutating_handler = (
            proven_non_mutating_handler(a.get("onclick", ""), self.source)
            if safe_click and "onclick" in a else None
        )
        if safe_click and not non_mutating_handler:
            non_mutating_handler = proven_delegated_click_handler(tag or kind, a, self.source)
        if disabled and unavailable_reason:
            state="UNAVAILABLE"
        elif task or (capability and capability in KNOWN_CAPABILITIES):
            state="GOVERNED"
        elif navigation_target or non_mutating_handler:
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
                "non_mutating_handler": non_mutating_handler,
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
            self._record("form", attrs, tag=t)
        elif t=="button":
            self._record("button", attrs, tag=t)
        elif t=="input":
            a=dict(attrs)
            if a.get("type","").lower() in {"submit","button","image"}:
                self._record("submit", attrs, tag=t)
            elif a.get("type","").lower()=="file":
                self._record("file_input", attrs, tag=t)
        elif t=="a":
            self._record("a", attrs, tag=t)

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
    parser=ActionParser(source=text)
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
        "navigation_rule":"Pure local HTML navigation and same-page DOM-only view handlers with statically checked arguments/function bodies are AVAILABLE_WITHOUT_MUTATION; network, persistence, navigation, submission, download, event-dispatch, opaque or mutating handlers remain UNMAPPED.",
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
