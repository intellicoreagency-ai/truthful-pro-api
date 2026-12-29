import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { allow } from '../src/security'
import { flushUser, mailbox } from '../src/mail'
import { listQuoteVersions } from '../src/finance'
import { sealText } from '../src/crypto'
import type { Env } from '../src/types'

// Node 22+ includes SQLite; older @types/node in this repo has no declarations.
type SQLInputValue = string | number | bigint | Uint8Array | null
type SQLRow = Record<string, SQLInputValue>
type Statement = { get(...args: SQLInputValue[]): SQLRow | undefined; all(...args: SQLInputValue[]): SQLRow[]; run(...args: SQLInputValue[]): { changes: number | bigint } }
type Database = { exec(sql: string): void; prepare(sql: string): Statement; close(): void }
const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: new (path: string) => Database }

// Exercise the actual SQL against isolated SQLite, without a network or account.
function fixture() {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE rate_limits (key TEXT NOT NULL, window INTEGER NOT NULL, count INTEGER NOT NULL, PRIMARY KEY(key,window)); CREATE TABLE users (id TEXT PRIMARY KEY, email_enc TEXT, pending_email_enc TEXT, email_verified_at INTEGER, language TEXT, email_lang TEXT, deleted_at INTEGER); CREATE TABLE email_outbox (id TEXT PRIMARY KEY, user_id TEXT, kind TEXT, ref_id TEXT, attempts INTEGER DEFAULT 0, params_json TEXT, status TEXT DEFAULT \'pending\', due_at INTEGER DEFAULT 0, created_at INTEGER, sent_at INTEGER, last_error TEXT); CREATE TABLE requests (id TEXT PRIMARY KEY,data TEXT,status TEXT,deleted_at INTEGER);')
  db.exec(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../migrations/0034_email_flush_leases.sql'), 'utf8'))
  let queryCount = 0
  const adapter = {
    prepare(sql: string) {
      queryCount++
      const stmt = db.prepare(sql)
      return {
        bind(...args: SQLInputValue[]) {
          return {
            first: async () => stmt.get(...args) ?? null,
            all: async () => ({ results: stmt.all(...args) }),
            run: async () => ({ meta: { changes: Number(stmt.run(...args).changes) } }),
          }
        },
      }
    },
  }
  const env = { DB: adapter as unknown as D1Database, ENVIRONMENT: 'test', EMAIL_MODE: 'capture', DATA_KEY: Buffer.from(new Uint8Array(32)).toString('base64') } as Env
  return { db, env, queryCount: () => queryCount }
}

describe('readiness regressions (isolated SQLite)', () => {
  it('preserves 1,000 independent longer active windows during cleanup', async () => {
    const { db, env } = fixture()
    const original = Math.random
    Math.random = () => 0
    try {
      for (let i = 0; i < 1000; i++) {
        expect(await allow(env, 'long:' + i, 1, 3600)).toBe(true)
        expect(await allow(env, 'short:' + i, 1, 600)).toBe(true)
        expect(await allow(env, 'long:' + i, 1, 3600)).toBe(false)
      }
    } finally { Math.random = original; db.close() }
  })
  it('loads 100 quote versions in two queries, without exposing drafts or another request', async () => {
    const { db, env, queryCount } = fixture()
    try {
      db.exec("CREATE TABLE quotes (id TEXT PRIMARY KEY,request_id TEXT,version INTEGER,status TEXT,total_fils INTEGER,gov_fils INTEGER,vat_fils INTEGER,vat_rate_bp INTEGER,vat_trn TEXT,issued_at INTEGER,accepted_at INTEGER,declined_at INTEGER,decline_reason TEXT,quote_document_id TEXT,document_id TEXT,gov_pay_url TEXT); CREATE TABLE quote_items (quote_id TEXT,kind TEXT,description_ar TEXT,description_en TEXT,amount_fils INTEGER,position INTEGER); CREATE TABLE fin_documents (id TEXT PRIMARY KEY,request_id TEXT,number TEXT);")
      const q = db.prepare("INSERT INTO quotes (id,request_id,version,status,quote_document_id) VALUES (?,?,?,?,?)")
      const item = db.prepare("INSERT INTO quote_items VALUES (?,?,?,?,?,?)")
      for (let i = 1; i <= 100; i++) {
        q.run('q'+i, 'r', i, 'issued', 'doc'+i)
        item.run('q'+i, 'service_fee', 'AR', 'EN', i, 1)
      }
      q.run('draft','r',101,'draft',null)
      q.run('other','other',1,'issued',null)
      item.run('other','service_fee','private','private',1,1)
      db.prepare('INSERT INTO fin_documents VALUES (?,?,?)').run('doc1','r','Q1')
      const customer = await listQuoteVersions(env, 'r', false)
      expect(queryCount()).toBe(2)
      expect(customer).toHaveLength(100)
      expect(customer[0]).toMatchObject({ id: 'q1', number: 'Q1', items: [{ amount_fils: 1 }] })
      expect(customer.some(q => q.id === 'draft' || q.id === 'other')).toBe(false)
      const staff = await listQuoteVersions(env, 'r', true)
      expect(queryCount()).toBe(4)
      expect(staff).toHaveLength(101)
    } finally { db.close() }
  })
  it('serializes simultaneous outbox flushes without duplicating mail', async () => {
    const { db, env } = fixture()
    mailbox.length = 0
    try {
      const uid = 'test-user'
      const email = await sealText(env.DATA_KEY, 'user-email:' + uid, 'test@example.test')
      db.prepare('INSERT INTO users (id,email_enc,email_verified_at,language) VALUES (?,?,?,?)').run(uid, email, Date.now(), 'en')
      db.prepare('INSERT INTO email_outbox (id,user_id,kind,ref_id,params_json,created_at) VALUES (?,?,?,?,?,?)').run('event-1', uid, 'verification_code', 'ref', JSON.stringify({ code: '123456' }), Date.now())
      await Promise.all(Array.from({ length: 20 }, () => flushUser(env, uid)))
      expect(mailbox).toHaveLength(1)
      expect(db.prepare('SELECT status FROM email_outbox').get()?.status).toBe('sent')
      expect(db.prepare('SELECT COUNT(*) AS n FROM email_flush_leases').get()?.n).toBe(0)
    } finally { mailbox.length = 0; db.close() }
  })
})
