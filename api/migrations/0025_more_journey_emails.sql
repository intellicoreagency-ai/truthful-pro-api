-- Three more customer emails: request under review, request completed, invoice payment reminder (sent 3 days after the invoice if still unpaid).
-- due_at: the outbox only sends a row once it is due (0 = immediately).
CREATE TABLE email_outbox_v3 (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('welcome','invoice','request_received','documents_needed','under_review','completed','payment_reminder')),
  ref_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','skipped')),
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at INTEGER NOT NULL,
  sent_at INTEGER,
  due_at INTEGER NOT NULL DEFAULT 0
);
INSERT INTO email_outbox_v3 (id,user_id,kind,ref_id,status,attempts,last_error,created_at,sent_at) SELECT id,user_id,kind,ref_id,status,attempts,last_error,created_at,sent_at FROM email_outbox;
DROP TABLE email_outbox;
ALTER TABLE email_outbox_v3 RENAME TO email_outbox;
CREATE UNIQUE INDEX email_outbox_once ON email_outbox(user_id, kind, ref_id);
CREATE INDEX email_outbox_pending ON email_outbox(status, created_at);
