import { Controller, Get, Query, ParseFloatPipe, Optional } from '@nestjs/common'
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger'
import { WeatherService } from './weather.service'

@ApiTags('Clima')
@Controller('weather')
export class WeatherController {
  constructor(private readonly weatherService: WeatherService) {}

  @Get('forecast')
  @ApiOperation({ summary: 'Previsão do tempo atual + 7 dias (Open-Meteo)' })
  @ApiQuery({ name: 'lat', required: false, type: Number, description: 'Latitude (default: Maceió)' })
  @ApiQuery({ name: 'lng', required: false, type: Number, description: 'Longitude (default: Maceió)' })
  getForecast(
    @Query('lat', new ParseFloatPipe({ optional: true })) lat?: number,
    @Query('lng', new ParseFloatPipe({ optional: true })) lng?: number,
  ) {
    return this.weatherService.getForecast(lat, lng)
  }
}
