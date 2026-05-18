import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'
import { PrismaService } from '../../prisma/prisma.service'

// ─── Open-Meteo response types ────────────────────────────

interface OpenMeteoCurrentWeather {
  temperature_2m: number
  apparent_temperature: number
  relative_humidity_2m: number
  wind_speed_10m: number
  wind_direction_10m: number
  precipitation: number
  weather_code: number
  uv_index: number
  surface_pressure: number
  visibility: number
  cloud_cover: number
}

interface OpenMeteoHourly {
  time: string[]
  temperature_2m: number[]
  relative_humidity_2m: number[]
  precipitation: number[]
  wind_speed_10m: number[]
  weather_code: number[]
}

interface OpenMeteoDaily {
  time: string[]
  temperature_2m_max: number[]
  temperature_2m_min: number[]
  precipitation_sum: number[]
  weather_code: number[]
  uv_index_max: number[]
}

interface OpenMeteoResponse {
  current: OpenMeteoCurrentWeather
  hourly: OpenMeteoHourly
  daily: OpenMeteoDaily
}

// ─── Normalized types (matches frontend contract) ─────────

export interface WeatherCurrentDto {
  temperature: number
  feelsLike: number
  humidity: number
  windSpeed: number
  windDirection: number
  precipitation: number
  weatherCode: number
  weatherDescription: string
  uvIndex: number
  pressure: number
  visibility: number
  cloudCover: number
  updatedAt: string
}

export interface WeatherForecastDto {
  current: WeatherCurrentDto
  hourly: {
    time: string
    temperature: number
    humidity: number
    precipitation: number
    windSpeed: number
    weatherCode: number
  }[]
  daily: {
    date: string
    temperatureMax: number
    temperatureMin: number
    precipitationSum: number
    weatherCode: number
    uvIndexMax: number
  }[]
}

// ─── WMO weather code descriptions ────────────────────────

const WEATHER_CODES: Record<number, string> = {
  0: 'Céu limpo', 1: 'Predominantemente limpo', 2: 'Parcialmente nublado',
  3: 'Encoberto', 45: 'Neblina', 48: 'Neblina com geada',
  51: 'Garoa leve', 53: 'Garoa moderada', 55: 'Garoa intensa',
  61: 'Chuva leve', 63: 'Chuva moderada', 65: 'Chuva forte',
  80: 'Pancadas de chuva leves', 81: 'Pancadas de chuva moderadas',
  82: 'Pancadas de chuva fortes', 95: 'Tempestade',
  96: 'Tempestade com granizo', 99: 'Tempestade com granizo forte',
}

// ─── Service ───────────────────────────────────────────────

@Injectable()
export class WeatherService {
  private readonly logger = new Logger(WeatherService.name)
  private readonly client: AxiosInstance
  private readonly CACHE_TTL = 900 // 15 min
  private readonly SOURCE_ID = 'open-meteo'

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
    private readonly cache: CacheService,
    private readonly prisma: PrismaService,
  ) {
    this.client = this.http.createClient({
      baseURL: this.config.get<string>('OPEN_METEO_BASE_URL', 'https://api.open-meteo.com/v1'),
      timeoutMs: 10_000,
    })
  }

  async getForecast(lat?: number, lng?: number): Promise<WeatherForecastDto> {
    const resolvedLat = lat ?? this.config.get<number>('DEFAULT_LAT', -9.6659)
    const resolvedLng = lng ?? this.config.get<number>('DEFAULT_LNG', -35.7350)
    const cacheKey = `weather:forecast:${resolvedLat}:${resolvedLng}`

    return this.cache.getOrSet(
      cacheKey,
      () => this.fetchAndNormalize(resolvedLat, resolvedLng),
      this.CACHE_TTL,
    )
  }

  private async fetchAndNormalize(lat: number, lng: number): Promise<WeatherForecastDto> {
    const start = Date.now()
    try {
      const raw = await this.http.getWithRetry<OpenMeteoResponse>(
        this.client,
        '/forecast',
        {
          latitude: lat,
          longitude: lng,
          current: [
            'temperature_2m', 'apparent_temperature', 'relative_humidity_2m',
            'wind_speed_10m', 'wind_direction_10m', 'precipitation',
            'weather_code', 'uv_index', 'surface_pressure', 'visibility', 'cloud_cover',
          ].join(','),
          hourly: ['temperature_2m', 'relative_humidity_2m', 'precipitation', 'wind_speed_10m', 'weather_code'].join(','),
          daily: ['temperature_2m_max', 'temperature_2m_min', 'precipitation_sum', 'weather_code', 'uv_index_max'].join(','),
          timezone: 'America/Maceio',
          forecast_days: 7,
          past_hours: 24,
        },
      )

      const latencyMs = Date.now() - start
      const normalized = this.normalize(raw)

      // Persist snapshot asynchronously
      this.persistSnapshot(lat, lng, raw, latencyMs).catch((e) =>
        this.logger.warn('Failed to persist weather snapshot', e),
      )

      return normalized
    } catch (err) {
      // Update source status on failure
      await this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
      }).catch(() => null)
      throw err
    }
  }

  private normalize(raw: OpenMeteoResponse): WeatherForecastDto {
    const c = raw.current
    return {
      current: {
        temperature: c.temperature_2m,
        feelsLike: c.apparent_temperature,
        humidity: c.relative_humidity_2m,
        windSpeed: c.wind_speed_10m,
        windDirection: c.wind_direction_10m,
        precipitation: c.precipitation,
        weatherCode: c.weather_code,
        weatherDescription: WEATHER_CODES[c.weather_code] ?? 'Desconhecido',
        uvIndex: c.uv_index,
        pressure: c.surface_pressure,
        visibility: c.visibility / 1000, // m → km
        cloudCover: c.cloud_cover,
        updatedAt: new Date().toISOString(),
      },
      hourly: raw.hourly.time.map((time, i) => ({
        time,
        temperature: raw.hourly.temperature_2m[i] ?? 0,
        humidity: raw.hourly.relative_humidity_2m[i] ?? 0,
        precipitation: raw.hourly.precipitation[i] ?? 0,
        windSpeed: raw.hourly.wind_speed_10m[i] ?? 0,
        weatherCode: raw.hourly.weather_code[i] ?? 0,
      })),
      daily: raw.daily.time.map((date, i) => ({
        date,
        temperatureMax: raw.daily.temperature_2m_max[i] ?? 0,
        temperatureMin: raw.daily.temperature_2m_min[i] ?? 0,
        precipitationSum: raw.daily.precipitation_sum[i] ?? 0,
        weatherCode: raw.daily.weather_code[i] ?? 0,
        uvIndexMax: raw.daily.uv_index_max[i] ?? 0,
      })),
    }
  }

  private async persistSnapshot(lat: number, lng: number, raw: OpenMeteoResponse, latencyMs: number): Promise<void> {
    const c = raw.current
    await this.prisma.$transaction([
      this.prisma.weatherSnapshot.create({
        data: {
          sourceId: this.SOURCE_ID,
          lat, lng,
          city: 'Maceió',
          stateCode: 'AL',
          temperature: c.temperature_2m,
          feelsLike: c.apparent_temperature,
          humidity: c.relative_humidity_2m,
          windSpeed: c.wind_speed_10m,
          windDir: c.wind_direction_10m,
          precipitation: c.precipitation,
          weatherCode: c.weather_code,
          uvIndex: c.uv_index,
          pressure: c.surface_pressure,
          visibility: c.visibility / 1000,
          cloudCover: c.cloud_cover,
          rawPayload: raw as unknown as object,
        },
      }),
      this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null },
      }),
    ])
  }
}
