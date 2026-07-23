import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';

import { PaginatedResult } from '@shared/application/pagination';
import { parseDateRange } from '@shared/application/date-range';
import { Auth } from '@modules/identity/presentation/decorators/auth.decorator';
import { CurrentUser } from '@modules/identity/presentation/decorators/current-user.decorator';
import type { AuthenticatedUser } from '@modules/identity/presentation/jwt.strategy';

import { ConfirmSaleUseCase } from '../application/use-cases/confirm-sale.use-case';
import { GetSaleDetailUseCase } from '../application/use-cases/get-sale-detail.use-case';
import {
  GetTicketUseCase,
  TicketView,
} from '../application/use-cases/get-ticket.use-case';
import {
  ListSalesUseCase,
  SalesHistoryItemView,
} from '../application/use-cases/list-sales.use-case';
import { SaleView } from '../application/views';
import { ConfirmSaleDto } from './dtos/confirm-sale.dto';
import { ListSalesQueryDto } from './dtos/list-sales-query.dto';

@ApiTags('sales')
@Controller('sales')
export class SalesController {
  constructor(
    private readonly confirmSale: ConfirmSaleUseCase,
    private readonly listSales: ListSalesUseCase,
    private readonly getSaleDetail: GetSaleDetailUseCase,
    private readonly getTicket: GetTicketUseCase,
  ) {}

  @Post()
  @Auth()
  @ApiOperation({ summary: 'Confirmar venta (idempotente por id)' })
  @ApiCreatedResponse({ description: 'Venta creada' })
  @ApiOkResponse({ description: 'Venta ya existía (reenvío idempotente)' })
  async create(
    @Body() dto: ConfirmSaleDto,
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SaleView> {
    const result = await this.confirmSale.execute({
      id: dto.id,
      items: dto.items,
      paymentMethod: dto.paymentMethod,
      amountReceivedCents: dto.amountReceivedCents,
      createdByUserId: user.userId,
    });
    response.status(result.alreadyExisted ? HttpStatus.OK : HttpStatus.CREATED);
    return result.sale;
  }

  @Get()
  @Auth()
  @ApiOperation({ summary: 'Historial de ventas' })
  list(
    @Query() query: ListSalesQueryDto,
  ): Promise<PaginatedResult<SalesHistoryItemView>> {
    const { from, to } = parseDateRange(query.from, query.to);
    return this.listSales.execute({
      from,
      to,
      page: query.page,
      limit: query.limit,
    });
  }

  @Get(':id')
  @Auth()
  @ApiOperation({ summary: 'Detalle de una venta' })
  detail(@Param('id', ParseUUIDPipe) id: string): Promise<SaleView> {
    return this.getSaleDetail.execute(id);
  }

  @Get(':id/ticket')
  @Auth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Ticket imprimible de una venta' })
  ticket(@Param('id', ParseUUIDPipe) id: string): Promise<TicketView> {
    return this.getTicket.execute(id);
  }
}
