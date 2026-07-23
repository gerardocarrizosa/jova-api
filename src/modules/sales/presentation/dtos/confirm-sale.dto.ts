import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';

import { PaymentMethod } from '../../domain/payment-method';

export class ConfirmSaleItemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId: string;

  @ApiProperty({ example: 2, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity: number;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'IDs de opciones de modificadores seleccionadas',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  modifierOptionIds?: string[];

  @ApiPropertyOptional({ example: 'Sin azúcar', maxLength: 500 })
  @IsOptional()
  @IsString()
  @Length(0, 500)
  notes?: string;
}

export class ConfirmSaleDto {
  @ApiProperty({
    format: 'uuid',
    description: 'UUID generado por el cliente (idempotencia / offline)',
  })
  @IsUUID()
  id: string;

  @ApiProperty({ type: [ConfirmSaleItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ConfirmSaleItemDto)
  items: ConfirmSaleItemDto[];

  @ApiProperty({ enum: PaymentMethod })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({
    example: 10000,
    description: 'Monto recibido en centavos (solo efectivo)',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  amountReceivedCents?: number;
}
