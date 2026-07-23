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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PaginatedResult } from '@shared/application/pagination';
import { Role } from '@modules/identity/domain/user';
import { Auth } from '@modules/identity/presentation/decorators/auth.decorator';

import { ProductService } from '../application/products/product.service';
import { ProductView } from '../application/views';
import {
  CreateProductDto,
  SearchProductsQueryDto,
  SetProductStatusDto,
  UpdateProductDto,
  UpdateProductModifiersDto,
} from './dtos/product.dto';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = /^image\/(png|jpe?g|webp|gif)$/;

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

  @Post(':id/images')
  @Auth(Role.Administrator)
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_IMAGE_BYTES } }),
  )
  @ApiOperation({ summary: 'Agregar imagen a un producto' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  addImage(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<ProductView> {
    if (!file) {
      throw new BadRequestException('Image file is required');
    }
    if (!ALLOWED_IMAGE_MIME.test(file.mimetype)) {
      throw new BadRequestException('Unsupported image type');
    }
    return this.products.addImage({
      productId: id,
      buffer: file.buffer,
      originalName: file.originalname,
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
