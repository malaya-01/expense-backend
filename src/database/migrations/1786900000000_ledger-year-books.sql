-- Up Migration
-- Each calendar year is its own ledger book. Notes written in that book
-- belong to the book, not to a loose page key. Existing page notes are
-- copied into the year printed on the page (or the year they were saved).

CREATE TABLE IF NOT EXISTS ledger_books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL CHECK (year BETWEEN 1970 AND 2200),
  scope TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ledger_books_scope_chk CHECK (
    scope = 'all'
    OR scope ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ),
  UNIQUE (user_id, year, scope)
);

CREATE INDEX IF NOT EXISTS ledger_books_user_year_idx
  ON ledger_books (user_id, year DESC);

CREATE TABLE IF NOT EXISTS ledger_book_notes (
  book_id UUID NOT NULL REFERENCES ledger_books(id) ON DELETE CASCADE,
  page_key TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (book_id, page_key),
  CONSTRAINT ledger_book_notes_page_chk CHECK (
    page_key ~ '^([0-9]{4}-[0-9]{2}-[0-9]{2}|balances)#[0-9]{1,3}$'
  )
);

INSERT INTO ledger_books (user_id, year, scope)
SELECT DISTINCT
  n.user_id,
  CASE
    WHEN n.page_key ~ '^[0-9]{4}-' THEN CAST(substring(n.page_key FROM 1 FOR 4) AS INTEGER)
    ELSE CAST(EXTRACT(YEAR FROM n.updated_at) AS INTEGER)
  END,
  lower(n.book)
FROM ledger_page_notes n
WHERE btrim(n.body) <> ''
ON CONFLICT (user_id, year, scope) DO NOTHING;

INSERT INTO ledger_book_notes (book_id, page_key, body, created_at, updated_at)
SELECT
  b.id,
  n.page_key,
  n.body,
  n.created_at,
  n.updated_at
FROM ledger_page_notes n
JOIN ledger_books b
  ON b.user_id = n.user_id
 AND b.scope = lower(n.book)
 AND b.year = CASE
    WHEN n.page_key ~ '^[0-9]{4}-' THEN CAST(substring(n.page_key FROM 1 FOR 4) AS INTEGER)
    ELSE CAST(EXTRACT(YEAR FROM n.updated_at) AS INTEGER)
  END
WHERE btrim(n.body) <> ''
ON CONFLICT (book_id, page_key) DO UPDATE
  SET body = EXCLUDED.body,
      updated_at = EXCLUDED.updated_at;

-- Down Migration
DROP TABLE IF EXISTS ledger_book_notes;
DROP TABLE IF EXISTS ledger_books;
