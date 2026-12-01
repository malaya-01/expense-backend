import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

/** 'all' (the consolidated book) or an account id. */
export const BOOK_RE = /^(all|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
/** "2026-12-01#1" or "balances#1". */
export const PAGE_KEY_RE = /^(\d{4}-\d{2}-\d{2}|balances)#\d{1,3}$/;
/** A page holds a few lines of handwriting; this is far more than fits. */
export const NOTE_MAX = 4000;

export class LedgerBookQueryDto {
  @ApiProperty({ example: 'all' })
  @IsString()
  @Matches(BOOK_RE)
  book!: string;
}

export class EnsureLedgerBookDto extends LedgerBookQueryDto {
  @ApiProperty({ example: 2026 })
  @Type(() => Number)
  @IsInt()
  @Min(1970)
  @Max(2200)
  year!: number;
}

export class SaveLedgerNoteDto extends EnsureLedgerBookDto {
  @ApiProperty({ example: '2026-12-01#1' })
  @IsString()
  @Matches(PAGE_KEY_RE)
  page_key!: string;

  @ApiProperty({ description: 'The note; an empty string removes it.' })
  @IsString()
  @MaxLength(NOTE_MAX)
  body!: string;
}
