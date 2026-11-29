#!/usr/bin/env python3
"""Tests for scripts/vercel_static_contract.py and scripts/vercel-build.sh.

Both files reached main untested, and both were wrong at once:

  * the contract demanded a www -> apex redirect, so it went red the moment the
    owner removed that rule in 4e216de3 -- it asserted one particular answer
    instead of the property that matters (no redirect loop);
  * the build script's copy allow-list omitted vendor/, so the deployment it
    emitted was missing /vendor/supabase-js.js -- imported by 127 pages before
    they render anything -- while the script printed VERCEL_BUILD=PASS.

Every "must pass" case below is paired with a violator, because a gate that
never fires would satisfy the passing cases on its own (CLAUDE.md 8.4).
"""

import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONTRACT_SRC = os.path.join(ROOT, "scripts", "vercel_static_contract.py")
BUILD_SRC = os.path.join(ROOT, "scripts", "vercel-build.sh")
ENHANCER_SRC = os.path.join(ROOT, "scripts", "vercel-build-enhance.mjs")
MANIFEST_SRC = os.path.join(ROOT, "scripts", "omega-release-manifest.mjs")
LFS_GUARD_SRC = os.path.join(ROOT, "scripts", "lfs-pointer-guard.py")
PORTABLE_SRC = os.path.join(ROOT, "scripts", "portable-host-config.py")
VERSIONER_SRC = os.path.join(ROOT, "scripts", "version-static-assets.py")

# The contract gained two requirements after these tests were written: a
# page-shell enhancer, and git auto-deploy switched off in vercel.json so the
# promotion workflow is the only path to production. The fixture carries both,
# so the assertions below still exercise the checks they are named for rather
# than all failing on a missing prerequisite.
BASE_CONFIG = {
    "framework": None,
    "buildCommand": "bash scripts/vercel-build.sh",
    "installCommand": "",
    "outputDirectory": "public",
    "git": {"deploymentEnabled": {"*": False, "**": False, "main": False}},
    "redirects": [],
}

WWW_TO_APEX = {
    "source": "/:path*",
    "has": [{"type": "host", "value": "www.sydomega.com"}],
    "destination": "https://sydomega.com/:path*",
    "permanent": True,
}
APEX_TO_WWW = {
    "source": "/:path*",
    "has": [{"type": "host", "value": "sydomega.com"}],
    "destination": "https://www.sydomega.com/:path*",
    "permanent": True,
}


class Fixture:
    """A minimal repo the two scripts can run against."""

    def __init__(self):
        self.dir = tempfile.mkdtemp(prefix="vercel-contract-test-")
        os.makedirs(os.path.join(self.dir, "scripts"))
        shutil.copy(CONTRACT_SRC, os.path.join(self.dir, "scripts", "vercel_static_contract.py"))
        shutil.copy(BUILD_SRC, os.path.join(self.dir, "scripts", "vercel-build.sh"))
        shutil.copy(ENHANCER_SRC, os.path.join(self.dir, "scripts", "vercel-build-enhance.mjs"))
        shutil.copy(MANIFEST_SRC, os.path.join(self.dir, "scripts", "omega-release-manifest.mjs"))
        shutil.copy(PORTABLE_SRC, os.path.join(self.dir, "scripts", "portable-host-config.py"))
        shutil.copy(VERSIONER_SRC, os.path.join(self.dir, "scripts", "version-static-assets.py"))
        # the build fails closed when the LFS pointer guard is missing, so the sandbox must carry it like the real script set
        shutil.copy(LFS_GUARD_SRC, os.path.join(self.dir, "scripts", "lfs-pointer-guard.py"))
        self.write("index.html", "<!doctype html><html><head><title>t</title></head><body></body></html>")
        self.set_config(BASE_CONFIG)

    def write(self, rel, content):
        path = os.path.join(self.dir, rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(content)

    def set_config(self, config):
        self.write("vercel.json", json.dumps(config, indent=2))

    def config_with(self, **overrides):
        config = dict(BASE_CONFIG)
        config.update(overrides)
        self.set_config(config)

    def patch_build(self, old, new):
        path = os.path.join(self.dir, "scripts", "vercel-build.sh")
        with open(path, encoding="utf-8") as fh:
            text = fh.read()
        assert text.count(old) == 1, f"build anchor {old!r} not found exactly once"
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(text.replace(old, new))

    def run_contract(self, *args):
        r = subprocess.run(
            [sys.executable, os.path.join("scripts", "vercel_static_contract.py"), *args],
            cwd=self.dir, capture_output=True, text=True,
        )
        return r.returncode, r.stdout + r.stderr

    def run_build(self):
        r = subprocess.run(
            ["bash", os.path.join(self.dir, "scripts", "vercel-build.sh")],
            cwd=self.dir, capture_output=True, text=True,
        )
        return r.returncode, r.stdout + r.stderr

    def cleanup(self):
        shutil.rmtree(self.dir, ignore_errors=True)


class HostPolicyTests(unittest.TestCase):
    def setUp(self):
        self.fx = Fixture()

    def tearDown(self):
        self.fx.cleanup()

    def test_serving_both_hosts_directly_is_valid(self):
        # The state main is in after 4e216de3. The old gate failed this.
        self.fx.config_with(redirects=[])
        code, out = self.fx.run_contract()
        self.assertEqual(code, 0, out)
        self.assertIn("host_policy=serve_both_hosts_directly", out)

    def test_www_to_apex_canonicalization_is_valid(self):
        self.fx.config_with(redirects=[WWW_TO_APEX])
        code, out = self.fx.run_contract()
        self.assertEqual(code, 0, out)
        self.assertIn("host_policy=redirect_www_to_apex", out)

    def test_apex_to_www_canonicalization_is_valid(self):
        self.fx.config_with(redirects=[APEX_TO_WWW])
        code, out = self.fx.run_contract()
        self.assertEqual(code, 0, out)
        self.assertIn("host_policy=redirect_apex_to_www", out)

    def test_both_directions_is_a_redirect_loop(self):
        # VIOLATOR. Declaring both is the one host configuration that is always
        # broken, and nothing downstream of this gate would notice it.
        self.fx.config_with(redirects=[WWW_TO_APEX, APEX_TO_WWW])
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("host_redirect_loop", out)


class ConfigShapeTests(unittest.TestCase):
    def setUp(self):
        self.fx = Fixture()

    def tearDown(self):
        self.fx.cleanup()

    def test_help_prints_the_docstring_without_running(self):
        code, out = self.fx.run_contract("--help")
        self.assertEqual(code, 0, out)
        self.assertIn("Vercel static deployment contract", out)
        self.assertNotIn("VERCEL_STATIC_CONTRACT=", out)

    def test_a_framework_preset_is_rejected(self):
        self.fx.config_with(framework="nextjs")
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("framework_must_be_null", out)

    def test_output_directory_must_be_the_built_one(self):
        self.fx.config_with(outputDirectory=".")
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("outputDirectory_must_be_public", out)

    def test_git_auto_deploy_left_on_is_rejected(self):
        """VIOLATOR. Production is promoted by .github/workflows/vercel-production.yml;
        if Vercel also deploys on every push, two things race for the alias."""
        self.fx.config_with(git={"deploymentEnabled": {"*": True}})
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("automatic_git_deploy_must_be_disabled", out)

    def test_star_alone_leaves_slashed_branches_deploying(self):
        """VIOLATOR. minimatch "*" does not match "/", so with only "*": false every
        claude/..., feat/... and fix/... branch still built a preview and exhausted the
        free plan's 100 deployments/day (2026-10-04, 2026-10-05)."""
        self.fx.config_with(git={"deploymentEnabled": {"*": False, "main": True}})
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("automatic_git_deploy_must_be_disabled_for_slashed_branches", out)

    def test_main_git_auto_deploy_left_on_is_rejected(self):
        """The GitHub Actions promotion workflow must be the sole production deploy path."""
        self.fx.config_with(git={"deploymentEnabled": {"*": False, "**": False, "main": True}})
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("automatic_git_deploy_must_be_disabled_for_main", out)

    def test_git_key_absent_entirely_is_rejected(self):
        """Omitting the key is not the same as setting it false, and the default
        is on -- so an absent key must fail exactly like an enabled one."""
        config = dict(BASE_CONFIG)
        config.pop("git")
        self.fx.set_config(config)
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("automatic_git_deploy_must_be_disabled", out)

    def test_dropping_the_enhancer_fails_the_contract(self):
        os.remove(os.path.join(self.fx.dir, "scripts", "vercel-build-enhance.mjs"))
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("vercel-build-enhance.mjs", out)

    def test_dropping_vendor_from_the_build_fails_the_contract(self):
        # THE REGRESSION. vendor/ absent from the copy list is what took
        # /vendor/supabase-js.js off the deployment on 127 pages.
        self.fx.patch_build("for dir in vendor i18n", "for dir in i18n")
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("build_marker=", out)

    def test_dropping_the_reachability_check_fails_the_contract(self):
        self.fx.patch_build("unreachable_asset=${ref}", "skipped_asset=${ref}")
        code, out = self.fx.run_contract()
        self.assertEqual(code, 1, out)
        self.assertIn("build_marker=", out)


class BuildOutputTests(unittest.TestCase):
    """The build must refuse to emit an artifact the site cannot run."""

    def setUp(self):
        self.fx = Fixture()
        self.fx.write("vendor/supabase-js.js", "export const createClient = () => {};\n")

    def tearDown(self):
        self.fx.cleanup()

    def test_a_complete_surface_builds(self):
        self.fx.write("app.html", '<!doctype html><html><body><script src="/bg.js"></script></body></html>')
        self.fx.write("bg.js", "// present\n")
        code, out = self.fx.run_build()
        self.assertEqual(code, 0, out)
        self.assertIn("VERCEL_BUILD=PASS", out)
        self.assertTrue(os.path.isfile(os.path.join(self.fx.dir, "public", "vendor", "supabase-js.js")))

    def test_only_runtime_fetched_config_ships(self):
        """config/ held 68 internal files (security policies, migration provenance,
        live-runtime evidence) and all of them shipped, which also failed the Pages
        failover smoke on every main push. Only a file a shipped module fetches by a
        literal /config/<name>.json reference may reach public/ (2026-10-12)."""
        self.fx.write("app.html", '<!doctype html><html><body><script src="/mod.js"></script></body></html>')
        self.fx.write("mod.js", "fetch('/config/runtime.json');\n")
        self.fx.write("config/runtime.json", '{"used":true}')
        self.fx.write("config/internal-policy.json", '{"secret_shape":"internal"}')
        code, out = self.fx.run_build()
        self.assertEqual(code, 0, out)
        self.assertTrue(os.path.isfile(os.path.join(self.fx.dir, "public", "config", "runtime.json")))
        self.assertFalse(os.path.exists(os.path.join(self.fx.dir, "public", "config", "internal-policy.json")))

    def test_developer_and_operations_files_never_ship(self):
        """The build copies by extension, so every .json reached production: /.mcp.json answered HTTP 200 on the live
        site (an MCP endpoint URL), and package-lock.json, CI and alerting configs (one naming the owner's alert address)
        went with it. None is fetched by a page. A real runtime file must still ship (2026-11-29)."""
        self.fx.write("app.html", "<!doctype html><html><body></body></html>")
        self.fx.write("omega-agents.json", '{"runtime":true}')
        denied = [".mcp.json", ".pa11yci.json", "package-lock.json", "lighthouse-ci-config.json", "analytics-config.json",
                  "deployment-config.json", "monitoring-config.json", "multi-region-config.json", "ml-advanced-config.json",
                  "ml-segmentation-config.json", "autonomous-agents-config.json", "streaming-analytics-config.json"]
        for name in denied:
            self.fx.write(name, '{"dev":true}')
        self.fx.write("nested/package-lock.json", '{"dev":true}')
        code, out = self.fx.run_build()
        self.assertEqual(code, 0, out)
        pub = os.path.join(self.fx.dir, "public")
        self.assertTrue(os.path.isfile(os.path.join(pub, "omega-agents.json")), "a runtime data file must still ship")
        for name in denied + ["nested/package-lock.json"]:
            self.assertFalse(os.path.exists(os.path.join(pub, name)), name + " must not be deployed")

    def test_contract_published_config_ships_with_what_it_references(self):
        """omega-release-readiness.yml asserts three config files in public/ that no
        page fetches; config/public-config.txt publishes them, and anything a
        published config file references ships with it (the runtime manifest names
        the object model)."""
        self.fx.write("app.html", "<!doctype html><html><body></body></html>")
        self.fx.write("config/public-config.txt", "# comment\nmanifest.json\n")
        self.fx.write("config/manifest.json", '{"model":"/config/model.json"}')
        self.fx.write("config/model.json", '{}')
        self.fx.write("config/internal.json", '{}')
        code, out = self.fx.run_build()
        self.assertEqual(code, 0, out)
        pub = os.path.join(self.fx.dir, "public", "config")
        self.assertTrue(os.path.isfile(os.path.join(pub, "manifest.json")))
        self.assertTrue(os.path.isfile(os.path.join(pub, "model.json")))
        self.assertFalse(os.path.exists(os.path.join(pub, "internal.json")))

    def test_a_listed_config_file_that_does_not_exist_fails_the_build(self):
        self.fx.write("app.html", "<!doctype html><html><body></body></html>")
        self.fx.write("config/public-config.txt", "absent.json\n")
        code, out = self.fx.run_build()
        self.assertEqual(code, 1, out)
        self.assertIn("config/absent.json", out)

    def test_a_dropped_vendor_directory_fails_the_build(self):
        # VIOLATOR. Before this check the same tree printed VERCEL_BUILD=PASS.
        self.fx.patch_build("for dir in vendor i18n", "for dir in i18n")
        code, out = self.fx.run_build()
        self.assertEqual(code, 1, out)
        self.assertIn("public/vendor/supabase-js.js", out)

    def test_a_reference_to_a_file_that_is_not_emitted_fails_the_build(self):
        self.fx.write("app.html", '<!doctype html><html><body><script src="/absent.js"></script></body></html>')
        code, out = self.fx.run_build()
        self.assertEqual(code, 1, out)
        self.assertIn("unreachable_asset=/absent.js", out)

    def test_vercel_edge_paths_are_not_treated_as_missing(self):
        # /_vercel/* is injected by the platform, never built from the repo.
        self.fx.write("app.html", '<!doctype html><html><body><script src="/_vercel/insights/script.js"></script></body></html>')
        code, out = self.fx.run_build()
        self.assertEqual(code, 0, out)
        self.assertIn("VERCEL_BUILD=PASS", out)

    def test_a_missing_language_pack_fails_the_build(self):
        self.fx.write("i18n/fr.json", '{"a":"b"}')
        self.fx.patch_build("for dir in vendor i18n", "for dir in vendor")
        code, out = self.fx.run_build()
        self.assertEqual(code, 1, out)
        self.assertIn("i18n/fr.json", out)


if __name__ == "__main__":
    unittest.main()
