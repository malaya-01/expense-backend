import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Put,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { LedgerNotesService } from './ledger-notes.service';
import { SaveLedgerNoteDto } from './dto/ledger-notes.dto';
import { errorResponse, successResponse } from 'src/utils/response/response';
import { RequirePermissions } from 'src/helper/decorators/permissions.decorator';

@RequirePermissions('dashboard.access')
@ApiBearerAuth('bearer')
@Controller('ledger-notes')
export class LedgerNotesController {
  constructor(private readonly ledgerNotesService: LedgerNotesService) {}

  @Get()
  @ApiOperation({ summary: "Notes written on a ledger book's pages" })
  @ApiQuery({ name: 'book', example: 'all' })
  async list(@Req() req: Request, @Query('book') book: string, @Res() res: Response) {
    try {
      const data = await this.ledgerNotesService.list((req as any).user.id as string, String(book || 'all'));
      return res.status(HttpStatus.OK).send(successResponse(data, 'Ledger notes'));
    } catch (error) {
      const statusCode = error.status || error.statusCode || HttpStatus.BAD_REQUEST;
      return res
        .status(statusCode)
        .send(errorResponse(error.message || 'Failed to load ledger notes', statusCode));
    }
  }

  @Put()
  @ApiOperation({ summary: 'Write (or rub out) the notes on one ledger page' })
  async save(@Req() req: Request, @Body() dto: SaveLedgerNoteDto, @Res() res: Response) {
    try {
      const data = await this.ledgerNotesService.save((req as any).user.id as string, dto);
      return res.status(HttpStatus.OK).send(successResponse(data, 'Ledger note saved'));
    } catch (error) {
      const statusCode = error.status || error.statusCode || HttpStatus.BAD_REQUEST;
      return res
        .status(statusCode)
        .send(errorResponse(error.message || 'Failed to save the ledger note', statusCode));
    }
  }
}
