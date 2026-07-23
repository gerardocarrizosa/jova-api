import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsISO8601, IsOptional, Max, Min } from 'class-validator';

export class DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Fecha inicial (ISO 8601)',
    example: '2026-07-01',
  })
  @IsOptional()
  @IsISO8601()
  from?: string;

  @ApiPropertyOptional({
    description: 'Fecha final (ISO 8601)',
    example: '2026-07-31',
  })
  @IsOptional()
  @IsISO8601()
  to?: string;
}

export class TopProductsQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;
}
