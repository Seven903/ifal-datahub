import {
  Injectable, NotFoundException, ConflictException,
  Controller, Get, Post, Patch, Param, Body, UseGuards, Module,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { IsEmail, IsString, MinLength, IsEnum, IsOptional } from 'class-validator'
import { UserRole } from '../../common/enums'
import * as argon2 from 'argon2'
import { PrismaService } from '../../prisma/prisma.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { Roles } from '../../common/decorators/roles.decorator'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import type { JwtPayload } from '../../common/guards/jwt-auth.guard'

// ─── DTOs ──────────────────────────────────────────────────

export class CreateUserDto {
  @IsEmail() email!: string
  @IsString() name!: string
  @IsString() @MinLength(8) password!: string
  @IsEnum(UserRole) @IsOptional() role?: UserRole
}

export class UpdateUserDto {
  @IsString() @IsOptional() name?: string
  @IsEnum(UserRole) @IsOptional() role?: UserRole
}

// ─── Service ───────────────────────────────────────────────

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    })
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
    })
    if (!user) throw new NotFoundException(`Usuário ${id} não encontrado`)
    return user
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } })
    if (existing) throw new ConflictException('E-mail já cadastrado')

    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id })

    const user = await this.prisma.user.create({
      data: { email: dto.email, name: dto.name, passwordHash, role: dto.role ?? UserRole.viewer },
      select: { id: true, email: true, name: true, role: true, createdAt: true },
    })
    return user
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findById(id)
    return this.prisma.user.update({
      where: { id },
      data: dto,
      select: { id: true, email: true, name: true, role: true },
    })
  }

  async deactivate(id: string) {
    await this.findById(id)
    await this.prisma.user.update({ where: { id }, data: { isActive: false } })
  }
}

// ─── Controller ────────────────────────────────────────────

@ApiTags('Usuários')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Get()
  @Roles('admin')
  @ApiOperation({ summary: 'Listar todos os usuários (admin)' })
  findAll() { return this.service.findAll() }

  @Get('me')
  @ApiOperation({ summary: 'Perfil do usuário autenticado' })
  getMe(@CurrentUser() user: JwtPayload) {
    return this.service.findById(user.sub)
  }

  @Get(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Buscar usuário por ID (admin)' })
  findOne(@Param('id') id: string) { return this.service.findById(id) }

  @Post()
  @Roles('admin')
  @ApiOperation({ summary: 'Criar usuário (admin)' })
  create(@Body() dto: CreateUserDto) { return this.service.create(dto) }

  @Patch(':id')
  @Roles('admin')
  @ApiOperation({ summary: 'Atualizar usuário (admin)' })
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.service.update(id, dto)
  }
}

// ─── Module ────────────────────────────────────────────────

@Module({
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService],
})
export class UsersModule {}
