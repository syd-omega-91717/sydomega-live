/**
 * Vercel Speed Insights compatibility entrypoint.
 *
 * Canonical SYD OMEGA hosting is Cloudflare Pages. Vercel deployments are
 * disabled in vercel.json. Do not emit requests to Vercel telemetry endpoints
 * unless a future deployment explicitly opts in AND exposes a verified
 * analytics-consent grant.
 */
import { injectSpeedInsights } from './omega-speed-insights.js';

const explicitlyEnabled = window.OMEGA_VERCEL_ANALYTICS === true;
const consentGranted = document.documentElement.dataset.omegaAnalyticsConsent === 'granted';

if (explicitlyEnabled && consentGranted) {
  injectSpeedInsights();
}
