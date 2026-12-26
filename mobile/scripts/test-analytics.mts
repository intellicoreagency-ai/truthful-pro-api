import assert from 'node:assert';
import {
  sanitiseParams,
  setAnalyticsConsent,
  track,
} from '../src/analytics.ts';

// Personal data can never pass through.
assert.deepEqual(
  sanitiseParams({
    service_id: 'Family-Visa',
    name: 'Rashid',
    phone: '+971585144005',
    email: 'a@b.com',
    language: 'ar',
  }),
  { service_id: 'family-visa', language: 'ar' },
);

// Default denied + disabled build: nothing is sent.
(globalThis as { dataLayer?: unknown[] }).dataLayer = [];
assert.equal(track('app_open'), false);
setAnalyticsConsent('all');
assert.equal(track('app_open'), false); // still disabled without env flag

process.env.EXPO_PUBLIC_ANALYTICS_ENABLED = 'true';
assert.equal(track('service_view', { service_id: 'emirates-id' }), true);
assert.equal(track('not_a_real_event' as never), false);
setAnalyticsConsent('denied');
assert.equal(track('app_open'), false);

console.log('analytics tests passed');
