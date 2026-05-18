import { Controller, Get, Param, NotFoundException, Module } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { DataSourcesService } from './data-sources.service'
import { CacheService } from '../../common/cache.service'

@ApiTags('Fontes de Dados')
@Controller('sources')
export class DataSourcesController {
  constructor(private readonly service: DataSourcesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar todas as fontes de dados com status' })
  findAll() {
    return this.service.findAll()
  }

  @Get('health')
  @ApiOperation({ summary: 'Saúde geral do sistema de fontes' })
  health() {
    return this.service.getSystemHealth()
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhes de uma fonte por ID' })
  async findOne(@Param('id') id: string) {
    const source = await this.service.findById(id)
    if (!source) throw new NotFoundException(`Fonte ${id} não encontrada`)
    return source
  }
}

@Module({
  providers: [DataSourcesService, CacheService],
  controllers: [DataSourcesController],
  exports: [DataSourcesService],
})
export class DataSourcesModule {}
