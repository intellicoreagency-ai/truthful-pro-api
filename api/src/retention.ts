// Retention reporting for website inquiries — REPORT ONLY.
//
// Policy (owner decision, Topic D): website inquiries that were NOT converted
// into a client/request are retained for 12 months. This module only *counts*
// such inquiries by age bucket so the owner can review what would become due.
// It never deletes anything, and it must never be pointed at app requests
// (`requests`) or invoices (`fin_documents`): those are explicitly out of
// scope and are not read here at all.
//
// Where website inquiries actually live today (verified 2026-12-24):
//   - The website contact/newsletter forms are intercepted by
//     `website/form-shim.js` and POSTed to Formspree; on failure the visitor
//     is sent to WhatsApp with the message prefilled. Submissions therefore
//     sit in Formspree (plus the notification email it sends), NOT in this
//     Worker's D1 database. There is no inquiry/lead/contact table in
//     `api/migrations/` and no inquiry route in the API.
//   - Website booking links go to Brevo meetings, also external.
// So this system cannot count real inquiries yet: the report says so plainly
// (counts are null = unknown, never a misleading zero) until an export/API
// feed from Formspree (or a future first-party inquiry store) is connected.
// The counting logic below is ready for that feed and is unit-tested with
// synthetic records. Only timestamps + the converted flag are ever handled —
// no inquiry content is read, returned, or logged.

export const RETENTION_MONTHS = 12

/** The minimum shape needed for counting. Deliberately no name/email/message. */
export interface WebsiteInquiryStamp {
  createdAt: number // epoch ms
  converted: boolean // true once it became a client / app request
}

export interface AgeBuckets {
  under3Months: number
  from3To6Months: number
  from6To12Months: number
  over12Months: number // past the retention limit: due for owner review
}

export interface RetentionReport {
  policy: {
    retentionMonths: number
    scope: 'website_inquiries_not_converted_only'
    mode: 'report_only'
    deletionPerformed: false
    excluded: ['app_requests', 'invoices']
  }
  source: {
    storedInThisDatabase: boolean
    available: boolean
    location: string
  }
  countsByAgeBucket: AgeBuckets | null // null = unknown, not zero
  totalNotConverted: number | null
  dueForReviewOver12Months: number | null
  generatedAt: number
}

/** Epoch ms exactly `months` calendar months before `now` (UTC). */
export function monthsBefore(now: number, months: number): number {
  const d = new Date(now)
  d.setUTCMonth(d.getUTCMonth() - months)
  return d.getTime()
}

/**
 * Count non-converted website inquiries by age. Converted inquiries are
 * excluded entirely (they follow the client/request record, not this
 * policy). Records with a non-finite timestamp are ignored rather than
 * guessed into a bucket.
 */
export function countByAgeBucket(inquiries: readonly WebsiteInquiryStamp[], now: number): AgeBuckets {
  const c3 = monthsBefore(now, 3)
  const c6 = monthsBefore(now, 6)
  const c12 = monthsBefore(now, RETENTION_MONTHS)
  const buckets: AgeBuckets = { under3Months: 0, from3To6Months: 0, from6To12Months: 0, over12Months: 0 }
  for (const q of inquiries) {
    if (q.converted || !Number.isFinite(q.createdAt)) continue
    if (q.createdAt <= c12) buckets.over12Months++
    else if (q.createdAt <= c6) buckets.from6To12Months++
    else if (q.createdAt <= c3) buckets.from3To6Months++
    else buckets.under3Months++
  }
  return buckets
}

export function buildRetentionReport(now: number, inquiries: readonly WebsiteInquiryStamp[] | null): RetentionReport {
  const buckets = inquiries === null ? null : countByAgeBucket(inquiries, now)
  return {
    policy: {
      retentionMonths: RETENTION_MONTHS,
      scope: 'website_inquiries_not_converted_only',
      mode: 'report_only',
      deletionPerformed: false,
      excluded: ['app_requests', 'invoices'],
    },
    source: {
      storedInThisDatabase: false,
      available: inquiries !== null,
      location:
        'External: website contact/newsletter forms post to Formspree via website/form-shim.js ' +
        '(submissions + notification email live there, not in this D1 database); ' +
        'website booking links go to Brevo. Connect a Formspree export/API feed to populate counts.',
    },
    countsByAgeBucket: buckets,
    totalNotConverted: buckets
      ? buckets.under3Months + buckets.from3To6Months + buckets.from6To12Months + buckets.over12Months
      : null,
    dueForReviewOver12Months: buckets ? buckets.over12Months : null,
    generatedAt: now,
  }
}

/**
 * Current source adapter: no first-party inquiry store exists in this repo,
 * so there is nothing truthful to count. Returns null (unknown) instead of
 * fabricating zeros or — worse — counting app requests/invoices as a proxy.
 * When a Formspree export/API feed is approved and connected, return its
 * { createdAt, converted } stamps here; the report shape does not change.
 */
export function websiteInquiryStamps(): readonly WebsiteInquiryStamp[] | null {
  return null
}

export function websiteInquiryRetentionReport(now = Date.now()): RetentionReport {
  const report = buildRetentionReport(now, websiteInquiryStamps())
  // Counts only, never inquiry content (there is none here to leak).
  console.log(
    `retention_report scope=website_inquiries_not_converted mode=report_only ` +
      `source_available=${report.source.available} due_over_12m=${report.dueForReviewOver12Months ?? 'unknown'} deletion=none`,
  )
  return report
}
