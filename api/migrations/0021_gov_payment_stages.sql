-- Government fees paid in stages (owner, 11 Dec 2026): one transaction can need several authority payments (5 to 8 at
-- Dubai Economy), released step by step. The team adds each one with its amount and the authority's official link; the
-- customer pays the authority directly and uploads the receipt (PDF/JPG) here; the team verifies it.
CREATE TABLE gov_payments (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES requests(id),
  label_ar TEXT NOT NULL CHECK (length(label_ar) BETWEEN 1 AND 120),
  label_en TEXT NOT NULL CHECK (length(label_en) BETWEEN 1 AND 120),
  amount_fils INTEGER NOT NULL CHECK (amount_fils > 0),
  pay_url TEXT CHECK (pay_url IS NULL OR pay_url LIKE 'https://%'),
  status TEXT NOT NULL DEFAULT 'due' CHECK (status IN ('due','reported','verified','rejected','cancelled')),
  proof_file_id TEXT REFERENCES request_files(id),
  reference TEXT,
  note TEXT,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  reported_at INTEGER,
  decided_by TEXT,
  decided_at INTEGER
);
CREATE INDEX gov_payments_request ON gov_payments(request_id, created_at);
-- The Company fee can also be paid through a payment link the team sets on the request (bank or card link).
ALTER TABLE requests ADD COLUMN company_pay_url TEXT CHECK (company_pay_url IS NULL OR company_pay_url LIKE 'https://%');
