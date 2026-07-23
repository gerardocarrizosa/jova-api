import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Role } from '@modules/identity/domain/user';
import { Auth } from '@modules/identity/presentation/decorators/auth.decorator';

import { ModifierService } from '../application/modifiers/modifier.service';
import { ModifierView } from '../application/views';
import {
  CreateModifierDto,
  SetModifierStatusDto,
  UpdateModifierDto,
} from './dtos/modifier.dto';

@ApiTags('modifiers')
@Controller('modifiers')
export class ModifiersController {
  constructor(private readonly modifiers: ModifierService) {}

  @Get()
  @Auth()
  @ApiOperation({ summary: 'Listar modificadores' })
  list(): Promise<ModifierView[]> {
    return this.modifiers.list();
  }

  @Get(':id')
  @Auth()
  @ApiOperation({ summary: 'Obtener modificador' })
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<ModifierView> {
    return this.modifiers.getById(id);
  }

  @Post()
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Crear modificador' })
  create(@Body() dto: CreateModifierDto): Promise<ModifierView> {
    return this.modifiers.create(dto);
  }

  @Patch(':id')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Actualizar modificador' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateModifierDto,
  ): Promise<ModifierView> {
    return this.modifiers.update({ id, ...dto });
  }

  @Patch(':id/status')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Activar / desactivar modificador' })
  setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetModifierStatusDto,
  ): Promise<ModifierView> {
    return this.modifiers.setActive({ id, active: dto.active });
  }

  @Delete(':id')
  @Auth(Role.Administrator)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar modificador (soft delete)' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.modifiers.remove(id);
  }
}
