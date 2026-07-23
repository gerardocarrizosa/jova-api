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
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { Role } from '@modules/identity/domain/user';
import { Auth } from '@modules/identity/presentation/decorators/auth.decorator';

import { CategoryService } from '../application/categories/category.service';
import { CategoryView } from '../application/views';
import {
  CreateCategoryDto,
  ListCategoriesQueryDto,
  UpdateCategoryDto,
} from './dtos/category.dto';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoryService) {}

  @Get()
  @Auth()
  @ApiOperation({ summary: 'Listar categorías' })
  list(@Query() query: ListCategoriesQueryDto): Promise<CategoryView[]> {
    return this.categories.list(query.includeInactive);
  }

  @Get(':id')
  @Auth()
  @ApiOperation({ summary: 'Obtener categoría' })
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<CategoryView> {
    return this.categories.getById(id);
  }

  @Post()
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Crear categoría' })
  create(@Body() dto: CreateCategoryDto): Promise<CategoryView> {
    return this.categories.create(dto);
  }

  @Patch(':id')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Actualizar categoría' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCategoryDto,
  ): Promise<CategoryView> {
    return this.categories.update({ id, ...dto });
  }

  @Delete(':id')
  @Auth(Role.Administrator)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar categoría (soft delete)' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.categories.remove(id);
  }
}
