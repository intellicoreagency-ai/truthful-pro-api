-- WhatsApp registration intent: 'register' challenges may create the account after the
-- 6-digit reply code; 'signin' (default, incl. old rows) keeps link_required for unlinked numbers.
ALTER TABLE wa_challenges ADD COLUMN intent TEXT NOT NULL DEFAULT 'signin' CHECK (intent IN ('signin','register'));
