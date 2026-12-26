/**
 * Consent-gated analytics for the app (pure module, Node-testable).
 *
 * Default is DENIED: nothing is sent until the user grants consent in the
 * app AND the build enables analytics (EXPO_PUBLIC_ANALYTICS_ENABLED=true).
 * Events carry no personal data: names and parameters are allow-listed and
 * sanitised, so names, phone numbers, emails and document data can never
 * leak into GA4 / Meta / TikTok.
 *
 * Native SDKs (Firebase Analytics, Meta, TikTok) are a separate phase:
 * they need an EAS dev build, iOS ATT prompt, store privacy declarations
 * and updated legal texts. Until then track() only queues on web builds
 * where GTM is present; on native it is a safe no-op after consent checks.
 */
export type AnalyticsConsent = 'denied' | 'analytics' | 'all';

export const ANALYTICS_EVENTS = [
  'app_open',
  'screen_view',
  'service_view',
  'request_started',
  'request_submitted',
  'whatsapp_click',
  'phone_click',
  'booking_click',
  'sign_up',
  'login',
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

const PARAM_KEYS = new Set(['service_id', 'screen', 'source', 'campaign', 'language']);
const clean = (v: unknown): string | undefined => {
  if (typeof v !== 'string') return undefined;
  const s = v.toLowerCase().replace(/[^a-z0-9_.:-]/g, '').slice(0, 40);
  return s || undefined;
};

export function sanitiseParams(
  params?: Record<string, unknown>,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!params) return out;
  for (const [key, value] of Object.entries(params)) {
    if (!PARAM_KEYS.has(key)) continue;
    const v = clean(value);
    if (v) out[key] = v;
  }
  return out;
}

let consent: AnalyticsConsent = 'denied';
export const setAnalyticsConsent = (c: AnalyticsConsent) => {
  consent = c;
};
export const getAnalyticsConsent = (): AnalyticsConsent => consent;

export const analyticsEnabled = (): boolean =>
  process.env.EXPO_PUBLIC_ANALYTICS_ENABLED === 'true';

export function track(event: AnalyticsEvent, params?: Record<string, unknown>): boolean {
  if (!analyticsEnabled() || consent === 'denied') return false;
  if (!(ANALYTICS_EVENTS as readonly string[]).includes(event)) return false;
  const payload = { event, ...sanitiseParams(params) };
  const g = globalThis as { dataLayer?: unknown[] };
  if (Array.isArray(g.dataLayer)) {
    g.dataLayer.push(payload);
    return true;
  }
  return false; // native: no SDK yet, never block the app
}
