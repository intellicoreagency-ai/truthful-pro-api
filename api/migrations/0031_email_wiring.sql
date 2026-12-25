-- Email wiring for the 120 Brevo templates (20 kinds x 6 languages, ids 190-309): the outbox
-- CHECK lists the kinds, so the table is rebuilt with all 20 (rows kept). confirmed/code/
-- email_change_alert are sent directly today, but are listed so they can queue later.
CREATE TABLE email_outbox_v4 (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('welcome','confirm_reminder','confirmed','code','email_change_alert','request_received','documents_needed','documents_received','quote_sent','government_fees','invoice','payment_reminder','receipt_rejected','payment_received','under_review','submitted','status_update','completed','review_request','renewal_reminder')),
  ref_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','skipped')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  sent_at INTEGER,
  due_at INTEGER NOT NULL DEFAULT 0
);
INSERT INTO email_outbox_v4 (id,user_id,kind,ref_id,status,attempts,last_error,created_at,sent_at,due_at) SELECT id,user_id,kind,ref_id,status,attempts,last_error,created_at,sent_at,due_at FROM email_outbox;
DROP TABLE email_outbox;
ALTER TABLE email_outbox_v4 RENAME TO email_outbox;
CREATE UNIQUE INDEX email_outbox_once ON email_outbox(user_id, kind, ref_id);
CREATE INDEX email_outbox_pending ON email_outbox(status, created_at);
