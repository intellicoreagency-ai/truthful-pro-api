-- Which slot an uploaded file was sent for, and whether its content matched that document type (see src/docMatch.ts).
-- match_status: 'match' | 'review' (a person must look: unreadable, unsure, photo) | 'not_checked' (generic slot) | NULL (older uploads).
ALTER TABLE request_files ADD COLUMN doc_slot TEXT;
ALTER TABLE request_files ADD COLUMN match_status TEXT CHECK (match_status IS NULL OR match_status IN ('match','review','not_checked'));
ALTER TABLE request_files ADD COLUMN match_reason TEXT;
-- A replacement under review remembers which staff request it answers, so staff can accept it later.
ALTER TABLE request_files ADD COLUMN missing_id TEXT;
-- The document type staff asked for (a slot id); NULL = inferred from the label when the replacement arrives.
ALTER TABLE missing_documents ADD COLUMN doc_slot TEXT;
