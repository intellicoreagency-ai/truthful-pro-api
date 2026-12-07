-- VAT settings: one row, owner-only. No TRN = not registered for VAT: documents say so and no VAT is charged (never "0%").
CREATE TABLE tax_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  trn TEXT CHECK (trn IS NULL OR (length(trn) = 15 AND trn NOT GLOB '*[^0-9]*')),
  rate_bp INTEGER NOT NULL DEFAULT 500 CHECK (rate_bp BETWEEN 0 AND 2500),  -- basis points: 500 = 5%
  updated_by TEXT,
  updated_at INTEGER
);
INSERT INTO tax_settings (id) VALUES (1);
-- The VAT on a quote is fixed when it is sent: the customer approves that exact amount, and the invoice copies it.
ALTER TABLE quotes ADD COLUMN vat_fils INTEGER NOT NULL DEFAULT 0 CHECK (vat_fils >= 0);
ALTER TABLE quotes ADD COLUMN vat_rate_bp INTEGER;
ALTER TABLE quotes ADD COLUMN vat_trn TEXT;
