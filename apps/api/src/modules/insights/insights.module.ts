import { Controller, Get, Post, UseGuards, Module } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import { InsightsService } from './insights.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { Roles } from '../../common/decorators/roles.decorator'
import { RolesGuard } from '../../common/guards/roles.guard'
import { CacheService } from '../../common/cache.service'
import { WeatherModule } from '../weather/weather.module'
import { AirQualityModule } from '../air-quality/air-quality.module'

@ApiTags('Insights')
@Controller('insights')
export class InsightsController {
  constructor(private readonly service: InsightsService) {}

  @Get()
  @ApiOperation({ summary: 'Listar insights gerados automaticamente' })
  getAll() {
    return this.service.getAll()
  }

  @Post('generate')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'analyst')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Forçar geração de insights (admin/analyst)' })
  async generate() {
    const count = await this.service.generate()
    return { generated: count, generatedAt: new Date().toISOString() }
  }
}

@Module({
  imports: [WeatherModule, AirQualityModule],
  providers: [InsightsService, CacheService],
  controllers: [InsightsController],
  exports: [InsightsService],
})
export class InsightsModule {}
