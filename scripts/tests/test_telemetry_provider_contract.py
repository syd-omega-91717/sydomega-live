import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


class TelemetryProviderContractTests(unittest.TestCase):
    def test_vercel_analytics_requires_explicit_provider_opt_in_and_consent(self):
        source = (ROOT / "omega-analytics-init.js").read_text(encoding="utf-8")
        self.assertIn("window.OMEGA_VERCEL_ANALYTICS === true", source)
        self.assertIn("dataset.omegaAnalyticsConsent === 'granted'", source)
        self.assertIn("if (explicitlyEnabled && consentGranted)", source)

    def test_vercel_speed_insights_requires_explicit_provider_opt_in_and_consent(self):
        source = (ROOT / "omega-speed-insights-init.js").read_text(encoding="utf-8")
        self.assertIn("window.OMEGA_VERCEL_ANALYTICS === true", source)
        self.assertIn("dataset.omegaAnalyticsConsent === 'granted'", source)
        self.assertIn("if (explicitlyEnabled && consentGranted)", source)

    def test_cloudflare_is_the_canonical_static_host_and_vercel_auto_deploy_is_disabled(self):
        config = (ROOT / "vercel.json").read_text(encoding="utf-8")
        self.assertIn('"main": false', config)
        self.assertIn('"**": false', config)


if __name__ == "__main__":
    unittest.main()
