import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import { parseDateRange, todayRange } from '@shared/application/date-range';
import { Auth } from '@modules/identity/presentation/decorators/auth.decorator';
import { Role } from '@modules/identity/domain/user';

import { SALES_REPORT_QUERY } from '../application/sales-report.query';
import type {
  SalesReportQuery,
  SalesSummary,
  TopProduct,
} from '../application/sales-report.query';
import {
  DateRangeQueryDto,
  TopProductsQueryDto,
} from './dtos/report-query.dto';

@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(
    @Inject(SALES_REPORT_QUERY) private readonly reports: SalesReportQuery,
  ) {}

  @Get('today')
  @Auth(Role.Administrator)
  @ApiOperation({
    summary: 'Ventas de hoy: total, número de ventas y desglose por método',
  })
  @ApiOkResponse({ description: 'Resumen del día en curso' })
  today(): Promise<SalesSummary> {
    return this.reports.summary(todayRange());
  }

  @Get('summary')
  @Auth(Role.Administrator)
  @ApiOperation({
    summary: 'Total vendido y desglose por método en un periodo',
  })
  @ApiOkResponse({ description: 'Resumen del periodo' })
  summary(@Query() query: DateRangeQueryDto): Promise<SalesSummary> {
    return this.reports.summary(parseDateRange(query.from, query.to));
  }

  @Get('top-products')
  @Auth(Role.Administrator)
  @ApiOperation({
    summary: 'Productos más vendidos (por unidades) en un periodo',
  })
  @ApiOkResponse({ description: 'Ranking de productos' })
  topProducts(@Query() query: TopProductsQueryDto): Promise<TopProduct[]> {
    return this.reports.topProducts(
      parseDateRange(query.from, query.to),
      query.limit,
    );
  }
}
