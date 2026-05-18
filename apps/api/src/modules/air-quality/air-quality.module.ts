import { Controller, Get, Query, ParseFloatPipe, Module } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger'
import { AirQualityService } from './air-quality.service'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'

@ApiTags('Qualidade do Ar')
@Controller('air-quality')
export class AirQualityController {
  constructor(private readonly service: AirQualityService) {}

  @Get('current')
  @ApiOperation({ summary: 'Leitura atual de qualidade do ar (OpenAQ)' })
  @ApiQuery({ name: 'lat', required: false, type: Number })
  @ApiQuery({ name: 'lng', required: false, type: Number })
  getCurrent(
    @Query('lat', new ParseFloatPipe({ optional: true })) lat?: number,
    @Query('lng', new ParseFloatPipe({ optional: true })) lng?: number,
  ) {
    return this.service.getCurrent(lat, lng)
  }
}

@Module({
  providers: [AirQualityService, HttpClientService, CacheService],
  controllers: [AirQualityController],
  exports: [AirQualityService],
})
export class AirQualityModule {}
