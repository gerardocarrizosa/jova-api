import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

import { FolioGenerator } from '../../application/ports/folio-generator.port';

export const FOLIO_SEQUENCE = 'orders_folio_seq';

/** Folios consecutivos y únicos mediante una secuencia de PostgreSQL. */
@Injectable()
export class PgSequenceFolioGenerator implements FolioGenerator {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async next(): Promise<number> {
    const rows = await this.dataSource.query<Array<{ folio: string }>>(
      `SELECT nextval('${FOLIO_SEQUENCE}') AS folio`,
    );
    return Number(rows[0].folio);
  }
}
