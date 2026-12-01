import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import {
  BOOK_RE,
  PAGE_KEY_RE,
  type EnsureLedgerBookDto,
  type SaveLedgerNoteDto,
} from './dto/ledger-notes.dto';

export type LedgerBookRow = {
  id: string;
  year: number;
  scope: string;
  updated_at: string;
};

export type LedgerNote = { page_key: string; body: string; updated_at: string };

@Injectable()
export class LedgerNotesService {
  constructor(@Inject('PG_POOL') private readonly pgPool: Pool) {}

  async listBooks(userId: string, scope: string): Promise<LedgerBookRow[]> {
    const book = this.scope(scope);
    const result = await this.pgPool.query(
      `SELECT id, year, scope, updated_at
         FROM ledger_books
        WHERE user_id = $1 AND scope = $2
        ORDER BY year DESC`,
      [userId, book],
    );
    return result.rows;
  }

  /** One row per year. Opening the visual book records it. */
  async ensureBook(userId: string, dto: EnsureLedgerBookDto): Promise<LedgerBookRow> {
    const book = this.scope(dto.book);
    const year = this.year(dto.year);
    const result = await this.pgPool.query(
      `INSERT INTO ledger_books (user_id, year, scope)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, year, scope)
       DO UPDATE SET updated_at = NOW()
       RETURNING id, year, scope, updated_at`,
      [userId, year, book],
    );
    return result.rows[0];
  }

  async list(userId: string, scope: string, year: number): Promise<LedgerNote[]> {
    const book = this.scope(scope);
    const y = this.year(year);
    const result = await this.pgPool.query(
      `SELECT n.page_key, n.body, n.updated_at
         FROM ledger_book_notes n
         JOIN ledger_books b ON b.id = n.book_id
        WHERE b.user_id = $1 AND b.scope = $2 AND b.year = $3
        ORDER BY n.page_key`,
      [userId, book, y],
    );
    return result.rows;
  }

  async save(userId: string, dto: SaveLedgerNoteDto): Promise<LedgerNote> {
    if (!PAGE_KEY_RE.test(dto.page_key)) throw new BadRequestException('Unknown page');
    const ensured = await this.ensureBook(userId, dto);
    if (dto.body.trim() === '') {
      await this.pgPool.query(
        `DELETE FROM ledger_book_notes WHERE book_id = $1 AND page_key = $2`,
        [ensured.id, dto.page_key],
      );
      return { page_key: dto.page_key, body: '', updated_at: new Date().toISOString() };
    }
    const result = await this.pgPool.query(
      `INSERT INTO ledger_book_notes (book_id, page_key, body)
       VALUES ($1, $2, $3)
       ON CONFLICT (book_id, page_key)
       DO UPDATE SET body = EXCLUDED.body, updated_at = NOW()
       RETURNING page_key, body, updated_at`,
      [ensured.id, dto.page_key, dto.body],
    );
    return result.rows[0];
  }

  private scope(scope: string) {
    const book = String(scope || '').toLowerCase();
    if (!BOOK_RE.test(book)) throw new BadRequestException('Unknown book');
    return book;
  }

  private year(year: number) {
    const y = Number(year);
    if (!Number.isInteger(y) || y < 1970 || y > 2200) {
      throw new BadRequestException('Unknown year');
    }
    return y;
  }
}
