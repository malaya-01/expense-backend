import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { BOOK_RE, type SaveLedgerNoteDto } from './dto/ledger-notes.dto';

export type LedgerNote = { page_key: string; body: string; updated_at: string };

@Injectable()
export class LedgerNotesService {
  constructor(@Inject('PG_POOL') private readonly pgPool: Pool) {}

  async list(userId: string, book: string): Promise<LedgerNote[]> {
    if (!BOOK_RE.test(book)) throw new BadRequestException('Unknown book');
    const result = await this.pgPool.query(
      `SELECT page_key, body, updated_at FROM ledger_page_notes
       WHERE user_id = $1 AND book = $2
       ORDER BY page_key`,
      [userId, book.toLowerCase()],
    );
    return result.rows;
  }

  async save(userId: string, dto: SaveLedgerNoteDto): Promise<LedgerNote> {
    const book = dto.book.toLowerCase();
    if (dto.body.trim() === '') {
      await this.pgPool.query(
        `DELETE FROM ledger_page_notes WHERE user_id = $1 AND book = $2 AND page_key = $3`,
        [userId, book, dto.page_key],
      );
      return { page_key: dto.page_key, body: '', updated_at: new Date().toISOString() };
    }
    const result = await this.pgPool.query(
      `INSERT INTO ledger_page_notes (user_id, book, page_key, body)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, book, page_key)
       DO UPDATE SET body = EXCLUDED.body, updated_at = NOW()
       RETURNING page_key, body, updated_at`,
      [userId, book, dto.page_key, dto.body],
    );
    return result.rows[0];
  }
}
