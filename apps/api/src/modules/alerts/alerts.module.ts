import {
  Controller, Get, Param, Query, Post, UseGuards, Module,
  ParseBoolPipe, ParseIntPipe, NotFoundException,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger'
import { AlertsService } from './alerts.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { Roles } from '../../common/decorators/roles.decorator'
import { RolesGuard } from '../../common/guards/roles.guard'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'

@ApiTags('Alertas')
@Controller('alerts')
export class AlertsController {
  constructor(private readonly service: AlertsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar alertas com filtros opcionais' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'severity', required: false })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  findAll(
    @Query('category') category?: string,
    @Query('severity') severity?: string,
    @Query('isActive', new ParseBoolPipe({ optional: true })) isActive?: boolean,
    @Query('limit', new ParseIntPipe({ optional: true })) limit?: number,
    @Query('offset', new ParseIntPipe({ optional: true })) offset?: number,
  ) {
    return this.service.findAll({ category, severity, isActive, limit, offset })
  }

  @Get(':id')
  @ApiOperation({ summary: 'Buscar alerta por ID' })
  async findOne(@Param('id') id: string) {
    const alert = await this.service.findById(id)
    if (!alert) throw new NotFoundException(`Alerta ${id} não encontrado`)
    return alert
  }

  @Post('sync')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'analyst')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sincronizar alertas do INMET (admin/analyst)' })
  async sync() {
    const inserted = await this.service.syncFromInmet()
    return { inserted, syncedAt: new Date().toISOString() }
  }
}

@Module({
  providers: [AlertsService, HttpClientService, CacheService],
  controllers: [AlertsController],
  exports: [AlertsService],
})
export class AlertsModule {}
