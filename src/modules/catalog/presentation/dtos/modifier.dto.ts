import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  ValidateNested,
} from 'class-validator';

class ModifierOptionDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  id?: string;

  @ApiProperty({ example: 'Leche de almendra' })
  @IsString()
  @Length(2, 150)
  name: string;

  @ApiProperty({ example: 1500, description: 'Precio extra en centavos' })
  @IsInt()
  @Min(0)
  priceCents: number;
}

export class CreateModifierDto {
  @ApiProperty({ example: 'Tipo de leche' })
  @IsString()
  @Length(2, 150)
  name: string;

  @ApiProperty({ enum: ['single', 'multiple'] })
  @IsIn(['single', 'multiple'])
  selectionType: 'single' | 'multiple';

  @ApiProperty({ example: true })
  @IsBoolean()
  required: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  active: boolean;

  @ApiProperty({ type: [ModifierOptionDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ModifierOptionDto)
  options: ModifierOptionDto[];
}

export class UpdateModifierDto {
  @ApiProperty({ example: 'Tipo de leche' })
  @IsString()
  @Length(2, 150)
  name: string;

  @ApiProperty({ enum: ['single', 'multiple'] })
  @IsIn(['single', 'multiple'])
  selectionType: 'single' | 'multiple';

  @ApiProperty({ example: true })
  @IsBoolean()
  required: boolean;

  @ApiProperty({ example: true })
  @IsBoolean()
  active: boolean;

  @ApiProperty({ type: [ModifierOptionDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ModifierOptionDto)
  options: ModifierOptionDto[];
}

export class SetModifierStatusDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  active: boolean;
}
