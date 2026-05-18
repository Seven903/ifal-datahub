import { Controller, Get, Module } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { TransportService } from './transport.service'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'

@ApiTags('Transporte Público')
@Controller('transport')
export class TransportController {
  constructor(private readonly service: TransportService) {}

  @Get('lines')
  @ApiOperation({ summary: 'Status das linhas de ônibus (SMTT Maceió)' })
  getLines() {
    return this.service.getLines()
  }
}

@Module({
  providers: [TransportService, HttpClientService, CacheService],
  controllers: [TransportController],
  exports: [TransportService],
})
export class TransportModule {}
