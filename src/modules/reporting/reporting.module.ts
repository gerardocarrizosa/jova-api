import { Module } from '@nestjs/common';

import { SALES_REPORT_QUERY } from './application/sales-report.query';
import { TypeOrmSalesReportQuery } from './infrastructure/typeorm-sales-report.query';
import { ReportsController } from './presentation/reports.controller';

/**
 * Reporting no tiene dominio propio: son proyecciones de solo lectura (CQRS-lite)
 * sobre las tablas de Sales. Depende de Identity solo a nivel presentación (guards).
 */
@Module({
  controllers: [ReportsController],
  providers: [
    { provide: SALES_REPORT_QUERY, useClass: TypeOrmSalesReportQuery },
  ],
})
export class ReportingModule {}
