-- WhatsApp registration intent (renumbered 0029 -> 0030: 0029 is pending_email in main): 'register' challenges may create the account after the
-- 6-digit reply code; 'signin' (default, incl. old rows) keeps link_required for unlinked numbers.
ALTER TABLE wa_challenges ADD COLUMN intent TEXT NOT NULL DEFAULT 'signin' CHECK (intent IN ('signin','register'));
