-- Up Migration
-- Hand-written notes at the foot of a ledger page. One row per
-- (user, book, page). `book` is 'all' for the consolidated book or an account
-- id; `page_key` is the page's date and part ("2026-12-01#1") or
-- "balances#1". A note is deleted by saving it empty.
CREATE TABLE IF NOT EXISTS ledger_page_notes (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book TEXT NOT NULL,
  page_key TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, book, page_key)
);

-- Down Migration
DROP TABLE IF EXISTS ledger_page_notes;
