import { Controller, Get, Header, Module } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiExcludeController } from '@nestjs/swagger'
import { MetricsService } from './metrics.service'

// Metrics endpoint is excluded from Swagger (scraped by Prometheus directly)
@ApiExcludeController()
@Controller('metrics')
export class MetricsController {
  constructor(private readonly service: MetricsService) {}

  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  @ApiOperation({ summary: 'Prometheus metrics scrape endpoint' })
  async getMetrics(): Promise<string> {
    return this.service.getMetrics()
  }
}

@Module({
  providers: [MetricsService],
  controllers: [MetricsController],
  exports: [MetricsService],
})
export class MetricsModule {}
