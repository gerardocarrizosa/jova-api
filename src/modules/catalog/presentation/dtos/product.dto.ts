import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ example: 'Latte' })
  @IsString()
  @Length(2, 150)
  name: string;

  @ApiPropertyOptional({
    example: 'Espresso con leche vaporizada',
    default: '',
  })
  @IsOptional()
  @IsString()
  @Length(0, 2000)
  description = '';

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId: string;

  @ApiProperty({ example: 5500, description: 'Precio en centavos' })
  @IsInt()
  @Min(0)
  priceCents: number;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'IDs de modificadores asignados al producto',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  modifierIds?: string[];
}

export class UpdateProductDto {
  @ApiProperty({ example: 'Latte' })
  @IsString()
  @Length(2, 150)
  name: string;

  @ApiProperty({ example: 'Espresso con leche vaporizada', default: '' })
  @IsString()
  @Length(0, 2000)
  description: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId: string;

  @ApiProperty({ example: 5500, description: 'Precio en centavos' })
  @IsInt()
  @Min(0)
  priceCents: number;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    description: 'IDs de modificadores asignados al producto',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  modifierIds?: string[];
}

export class UpdateProductModifiersDto {
  @ApiProperty({
    type: [String],
    format: 'uuid',
    description: 'IDs de modificadores asignados al producto en orden',
  })
  @IsArray()
  @IsUUID('all', { each: true })
  modifierIds: string[];
}

export class SetProductStatusDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  active: boolean;
}

export class RequestImageUploadDto {
  @ApiProperty({ example: 'foto.png' })
  @IsString()
  @IsNotEmpty()
  originalName: string;

  @ApiProperty({ example: 'image/png' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^image\/(png|jpe?g|webp|gif)$/)
  contentType: string;
}

export class ConfirmImageUploadDto {
  @ApiProperty({ example: 'products/uuid.png' })
  @IsString()
  @IsNotEmpty()
  path: string;
}

export class SearchProductsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(({ value }) =>
    value === undefined ? undefined : value === true || value === 'true',
  )
  @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ default: 50, minimum: 1, maximum: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit = 50;
}
