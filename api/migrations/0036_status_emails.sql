-- Customer's choice: request-progress emails on/off. Invoices, codes, required actions and security mail are always sent.
ALTER TABLE users ADD COLUMN status_emails INTEGER NOT NULL DEFAULT 1;
