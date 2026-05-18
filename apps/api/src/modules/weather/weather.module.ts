import { Module } from '@nestjs/common'
import { WeatherService } from './weather.service'
import { WeatherController } from './weather.controller'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'

@Module({
  providers: [WeatherService, HttpClientService, CacheService],
  controllers: [WeatherController],
  exports: [WeatherService],
})
export class WeatherModule {}
