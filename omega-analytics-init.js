/**
 * Vercel Web Analytics compatibility entrypoint.
 *
 * Canonical SYD OMEGA hosting is Cloudflare Pages. Vercel deployments are
 * disabled in vercel.json, and the Vercel endpoint is not present on the
 * production host. Keep this module inert unless a future deployment
 * explicitly opts in AND exposes a verified analytics-consent grant.
 */
import { inject } from './omega-analytics.js';

const explicitlyEnabled = window.OMEGA_VERCEL_ANALYTICS === true;
const consentGranted = document.documentElement.dataset.omegaAnalyticsConsent === 'granted';

if (explicitlyEnabled && consentGranted) {
  inject();
}
