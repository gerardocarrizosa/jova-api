import {
  BadRequestException,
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
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PaginatedResult } from '@shared/application/pagination';
import { Role } from '@modules/identity/domain/user';
import { Auth } from '@modules/identity/presentation/decorators/auth.decorator';

import { ProductService } from '../application/products/product.service';
import { ProductView } from '../application/views';
import {
  ConfirmImageUploadDto,
  CreateProductDto,
  RequestImageUploadDto,
  SearchProductsQueryDto,
  SetProductStatusDto,
  UpdateProductDto,
  UpdateProductModifiersDto,
} from './dtos/product.dto';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductService) {}

  @Get()
  @Auth()
  @ApiOperation({ summary: 'Buscar productos' })
  search(
    @Query() query: SearchProductsQueryDto,
  ): Promise<PaginatedResult<ProductView>> {
    return this.products.search(query);
  }

  @Get(':id')
  @Auth()
  @ApiOperation({ summary: 'Obtener producto' })
  getById(@Param('id', ParseUUIDPipe) id: string): Promise<ProductView> {
    return this.products.getById(id);
  }

  @Post()
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Crear producto' })
  create(@Body() dto: CreateProductDto): Promise<ProductView> {
    return this.products.create(dto);
  }

  @Patch(':id')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Actualizar producto' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductDto,
  ): Promise<ProductView> {
    return this.products.update({ id, ...dto });
  }

  @Patch(':id/status')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Activar / desactivar producto' })
  setStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetProductStatusDto,
  ): Promise<ProductView> {
    return this.products.setActive(id, dto.active);
  }

  @Patch(':id/modifiers')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Asignar / desasignar / reordenar modificadores' })
  updateModifiers(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProductModifiersDto,
  ): Promise<ProductView> {
    return this.products.updateModifiers({
      productId: id,
      modifierIds: dto.modifierIds,
    });
  }

  @Delete(':id')
  @Auth(Role.Administrator)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar producto (soft delete)' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.products.remove(id);
  }

  @Post(':id/images/upload-url')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Obtener URL firmada para subir imagen a GCS' })
  @ApiBody({ type: RequestImageUploadDto })
  requestImageUpload(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestImageUploadDto,
  ): Promise<{ path: string; uploadUrl: string }> {
    return this.products.requestImageUpload({
      productId: id,
      originalName: dto.originalName,
      contentType: dto.contentType,
    });
  }

  @Post(':id/images')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Confirmar imagen subida y asociarla al producto' })
  @ApiBody({ type: ConfirmImageUploadDto })
  confirmImageUpload(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ConfirmImageUploadDto,
  ): Promise<ProductView> {
    return this.products.confirmImageUpload({
      productId: id,
      path: dto.path,
    });
  }

  @Delete(':id/images/:imageId')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Eliminar imagen de un producto' })
  removeImage(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ): Promise<ProductView> {
    return this.products.removeImage(id, imageId);
  }
}
