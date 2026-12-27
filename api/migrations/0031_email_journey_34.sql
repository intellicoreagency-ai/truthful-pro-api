-- Email journey 34 steps x 6 languages (Brevo templates 679-882): widen the outbox CHECK to all
-- 34 kinds and store per-event template params. Rows are kept. Apply BEFORE deploying the code
-- that queues the new kinds (flushUser selects params_json).
CREATE TABLE email_outbox_v4 (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('welcome','confirm_email','confirm_reminder','confirmed','how_to_use','verification_code','password_reset','email_change_alert','request_received','documents_needed','documents_received','quote_sent','government_fees','invoice','payment_reminder','receipt_rejected','payment_received','under_review','submitted','status_update','completed','review_request','renewal_reminder','appointment_booked','appointment_reminder','inquiry_received','inquiry_reply','consultation_confirmed','prepare_documents','next_steps','draft_saved','book_appointment','followup_completed','thank_you')),
  ref_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','skipped')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  sent_at INTEGER,
  due_at INTEGER NOT NULL DEFAULT 0,
  params_json TEXT
);
INSERT INTO email_outbox_v4 (id,user_id,kind,ref_id,status,attempts,last_error,created_at,sent_at,due_at)
  SELECT id,user_id,kind,ref_id,status,attempts,last_error,created_at,sent_at,due_at FROM email_outbox;
DROP TABLE email_outbox;
ALTER TABLE email_outbox_v4 RENAME TO email_outbox;
CREATE UNIQUE INDEX email_outbox_once ON email_outbox(user_id, kind, ref_id);
CREATE INDEX email_outbox_pending ON email_outbox(status, created_at);
