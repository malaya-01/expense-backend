import { Module } from '@nestjs/common';
import { LedgerNotesController } from './ledger-notes.controller';
import { LedgerNotesService } from './ledger-notes.service';

@Module({
  controllers: [LedgerNotesController],
  providers: [LedgerNotesService],
})
export class LedgerNotesModule {}
