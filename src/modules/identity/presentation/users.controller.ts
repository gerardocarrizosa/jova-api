import {
  Body,
  Controller,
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

import { CreateUserUseCase } from '../application/use-cases/create-user.use-case';
import { ListUsersUseCase } from '../application/use-cases/list-users.use-case';
import { UpdateUserUseCase } from '../application/use-cases/update-user.use-case';
import { UserView } from '../application/user.view';
import { CreateUserDto, UpdateUserDto } from './dtos/user.dto';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(
    private readonly listUsers: ListUsersUseCase,
    private readonly createUser: CreateUserUseCase,
    private readonly updateUser: UpdateUserUseCase,
  ) {}

  @Get()
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Listar todos los usuarios' })
  list(): Promise<UserView[]> {
    return this.listUsers.execute();
  }

  @Post()
  @Auth(Role.Administrator)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crear un nuevo usuario' })
  create(@Body() dto: CreateUserDto): Promise<UserView> {
    return this.createUser.execute(dto);
  }

  @Patch(':id')
  @Auth(Role.Administrator)
  @ApiOperation({ summary: 'Actualizar un usuario' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserView> {
    return this.updateUser.execute({ id, ...dto });
  }
}
