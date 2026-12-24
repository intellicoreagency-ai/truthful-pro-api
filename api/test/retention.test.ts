import { beforeAll, afterAll, describe, expect, it } from 'vitest'
import { getPlatformProxy } from 'wrangler'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { app } from '../src/index'
import { buildRetentionReport, countByAgeBucket, monthsBefore } from '../src/retention'
import type { Env } from '../src/types'

const NOW = Date.UTC(2026, 11, 24, 12, 0, 0) // 2026-12-24
const monthsAgo = (m: number) => monthsBefore(NOW, m)

describe('retention counting (synthetic website inquiries)', () => {
  it('counts only non-converted inquiries, by age bucket, 12 months = due', () => {
    const buckets = countByAgeBucket(
      [
        { createdAt: monthsAgo(1), converted: false },
        { createdAt: monthsAgo(4), converted: false },
        { createdAt: monthsAgo(9), converted: false },
        { createdAt: monthsAgo(12), converted: false }, // exactly at the limit: due
        { createdAt: monthsAgo(30), converted: false },
        { createdAt: monthsAgo(30), converted: true }, // converted: never counted
        { createdAt: monthsAgo(1), converted: true },
        { createdAt: Number.NaN, converted: false }, // unusable stamp: ignored, not guessed
      ],
      NOW,
    )
    expect(buckets).toEqual({ under3Months: 1, from3To6Months: 1, from6To12Months: 1, over12Months: 2 })
  })

  it('report is report-only, excludes app requests/invoices, unknown counts are null not zero', () => {
    const unknown = buildRetentionReport(NOW, null)
    expect(unknown.policy).toMatchObject({
      retentionMonths: 12,
      scope: 'website_inquiries_not_converted_only',
      mode: 'report_only',
      deletionPerformed: false,
      excluded: ['app_requests', 'invoices'],
    })
    expect(unknown.countsByAgeBucket).toBeNull()
    expect(unknown.dueForReviewOver12Months).toBeNull()
    expect(unknown.source.storedInThisDatabase).toBe(false)

    const known = buildRetentionReport(NOW, [{ createdAt: monthsAgo(13), converted: false }])
    expect(known.totalNotConverted).toBe(1)
    expect(known.dueForReviewOver12Months).toBe(1)
  })
})

// Integration: seed this database with OLD app requests and OLD invoices and
// prove the owner report neither counts them nor deletes/touches anything.
let env: Env
let dispose: () => Promise<void>
const b64 = (n: number) => Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString('base64')
const sha256Hex = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')

const OWNER_TOKEN = 'o'.repeat(43)
const MANAGER_TOKEN = 'm'.repeat(43)
const OLD = Date.now() - 400 * 24 * 3600 * 1000 // > 12 months ago

async function seedStaff(id: string, role: string, token: string) {
  const now = Date.now()
  await env.DB.prepare('INSERT INTO staff (id,phone_hash,phone_enc,name,role,active,created_at) VALUES (?,?,?,?,?,1,?)')
    .bind(id, `hash-${id}`, 'enc', role, role, now)
    .run()
  await env.DB.prepare(
    'INSERT INTO staff_sessions (id,staff_id,access_hash,refresh_hash,access_expires_at,refresh_expires_at,created_at) VALUES (?,?,?,?,?,?,?)',
  )
    .bind(`sess-${id}`, id, await sha256Hex(token), await sha256Hex(token + 'r'), now + 3600_000, now + 3600_000, now)
    .run()
}

beforeAll(async () => {
  const p = await getPlatformProxy<Env>({ configPath: new URL('../wrangler.toml', import.meta.url).pathname, persist: false })
  dispose = p.dispose
  env = { ...p.env, PEPPER: b64(32), DATA_KEY: b64(32), ENVIRONMENT: 'test', DEV_OTP_ECHO: '1', SCANNER_MODE: 'fake-test' } as Env
  const dir = fileURLToPath(new URL('../migrations/', import.meta.url).href)
  for (const file of readdirSync(dir).filter((f: string) => f.endsWith('.sql')).sort()) {
    const sql: string = readFileSync(join(dir, file), 'utf8')
    const stmts = sql.split(/;\s*\n/).map((x: string) => x.trim()).filter(Boolean)
    await env.DB.batch(stmts.map((x) => env.DB.prepare(x)))
  }
  await seedStaff('owner-1', 'owner', OWNER_TOKEN)
  await seedStaff('manager-1', 'manager', MANAGER_TOKEN)
  // An old app request and an old invoice: both explicitly out of scope.
  await env.DB.prepare('INSERT INTO users (id,phone_hash,phone_enc,email_enc,created_at) VALUES (?,?,?,?,?)')
    .bind('user-1', 'hash-user-1', 'enc', 'enc-email', OLD)
    .run()
  await env.DB.prepare(
    "INSERT INTO requests (id,user_id,service_id,status,data,created_at,updated_at) VALUES ('req-old','user-1','emirates-id','completed',?, ?, ?)",
  )
    .bind(JSON.stringify({ note: 'SECRET-REQUEST-CONTENT' }), OLD, OLD)
    .run()
  await env.DB.prepare(
    "INSERT INTO fin_documents (id,request_id,doc_type,number,status,total_fils,snapshot,snapshot_hash,created_by,created_at) VALUES ('inv-old','req-old','invoice','INV-OLD-1','issued',1000,?,'h','owner-1',?)",
  )
    .bind(JSON.stringify({ note: 'SECRET-INVOICE-CONTENT' }), OLD)
    .run()
})
afterAll(async () => {
  await dispose?.()
})

const report = (token?: string) =>
  app.fetch(
    new Request('https://api.test/staff/v1/retention/website-inquiries/report', {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    }),
    env,
  )
const count = async (table: string) =>
  (await env.DB.prepare(`SELECT COUNT(*) n FROM ${table}`).first<{ n: number }>())!.n

describe('GET /staff/v1/retention/website-inquiries/report', () => {
  it('is owner-only', async () => {
    expect((await report()).status).toBe(401)
    expect((await report(MANAGER_TOKEN)).status).toBe(403)
    expect((await report(OWNER_TOKEN)).status).toBe(200)
  })

  it('does not count app requests or invoices, leaks no content, and deletes nothing', async () => {
    const before = { requests: await count('requests'), invoices: await count('fin_documents'), users: await count('users') }
    expect(before).toEqual({ requests: 1, invoices: 1, users: 1 })

    const res = await report(OWNER_TOKEN)
    expect(res.status).toBe(200)
    const text = await res.text()
    const { report: r } = JSON.parse(text) as { report: ReturnType<typeof buildRetentionReport> }

    // Website inquiries are external (Formspree/Brevo): unknown, not zero,
    // and emphatically not the seeded old request/invoice dressed up as counts.
    expect(r.source.storedInThisDatabase).toBe(false)
    expect(r.source.available).toBe(false)
    expect(r.countsByAgeBucket).toBeNull()
    expect(r.dueForReviewOver12Months).toBeNull()
    expect(r.policy.deletionPerformed).toBe(false)
    expect(r.policy.excluded).toEqual(['app_requests', 'invoices'])
    expect(text).not.toContain('SECRET-REQUEST-CONTENT')
    expect(text).not.toContain('SECRET-INVOICE-CONTENT')
    expect(text).not.toContain('INV-OLD-1')

    // Nothing deleted or soft-deleted, however old it is.
    expect(await count('requests')).toBe(before.requests)
    expect(await count('fin_documents')).toBe(before.invoices)
    expect(await count('users')).toBe(before.users)
    const req = await env.DB.prepare('SELECT deleted_at FROM requests WHERE id=?').bind('req-old').first<{ deleted_at: number | null }>()
    expect(req!.deleted_at).toBeNull()
  })
})
