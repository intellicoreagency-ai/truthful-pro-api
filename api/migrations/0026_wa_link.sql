-- Link a mobile number to an existing account by WhatsApp confirmation (no duplicate accounts).
ALTER TABLE wa_challenges ADD COLUMN user_id TEXT;
