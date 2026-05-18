import { Controller, Get, Module } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { TrafficService } from './traffic.service'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'

@ApiTags('Trânsito')
@Controller('traffic')
export class TrafficController {
  constructor(private readonly service: TrafficService) {}

  @Get('incidents')
  @ApiOperation({ summary: 'Ocorrências de trânsito em tempo real (Waze for Cities)' })
  getIncidents() {
    return this.service.getIncidents()
  }
}

@Module({
  providers: [TrafficService, HttpClientService, CacheService],
  controllers: [TrafficController],
  exports: [TrafficService],
})
export class TrafficModule {}
