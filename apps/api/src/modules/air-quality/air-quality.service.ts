import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'
import { PrismaService } from '../../prisma/prisma.service'

// ─── OpenAQ v3 response ────────────────────────────────────

interface OpenAQSensor {
  id: number
  name: string
  parameter: { name: string; units: string }
  latest: { value: number; datetime: { utc: string } }
}

interface OpenAQLocation {
  id: number
  name: string
  coordinates: { latitude: number; longitude: number }
  sensors: OpenAQSensor[]
}

interface OpenAQResponse {
  results: OpenAQLocation[]
}

// ─── Normalized AQI ────────────────────────────────────────

export interface AirQualityDto {
  aqi: number
  category: string
  pm25: number
  pm10: number
  o3: number
  no2: number
  so2: number
  co: number
  stationName: string
  location: { lat: number; lng: number; city: string; state: string; country: string }
  updatedAt: string
}

// ─── AQI calculation (US EPA breakpoints, simplified) ──────

function calcAqi(pm25: number): number {
  // Breakpoints: [C_low, C_high, AQI_low, AQI_high]
  const breakpoints = [
    [0, 12.0, 0, 50], [12.1, 35.4, 51, 100], [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200], [150.5, 250.4, 201, 300], [250.5, 350.4, 301, 400],
    [350.5, 500.4, 401, 500],
  ]
  for (const [cl, ch, il, ih] of breakpoints) {
    if (pm25 >= (cl ?? 0) && pm25 <= (ch ?? 0)) {
      return Math.round((((ih ?? 0) - (il ?? 0)) / ((ch ?? 0) - (cl ?? 0))) * (pm25 - (cl ?? 0)) + (il ?? 0))
    }
  }
  return 500
}

function getCategory(aqi: number): string {
  if (aqi <= 50) return 'good'
  if (aqi <= 100) return 'moderate'
  if (aqi <= 150) return 'unhealthy-sensitive'
  if (aqi <= 200) return 'unhealthy'
  if (aqi <= 300) return 'very-unhealthy'
  return 'hazardous'
}

// ─── Service ───────────────────────────────────────────────

@Injectable()
export class AirQualityService {
  private readonly logger = new Logger(AirQualityService.name)
  private readonly client: AxiosInstance
  private readonly CACHE_TTL = 3_600  // 1h
  private readonly SOURCE_ID = 'openaq'

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
    private readonly cache: CacheService,
    private readonly prisma: PrismaService,
  ) {
    const apiKey = this.config.get<string>('OPENAQ_API_KEY')
    this.client = this.http.createClient({
      baseURL: this.config.get<string>('OPENAQ_BASE_URL', 'https://api.openaq.org/v3'),
      timeoutMs: 15_000,
      headers: apiKey ? { 'X-API-Key': apiKey } : {},
    })
  }

  async getCurrent(lat?: number, lng?: number): Promise<AirQualityDto> {
    const resolvedLat = lat ?? this.config.get<number>('DEFAULT_LAT', -9.6659)
    const resolvedLng = lng ?? this.config.get<number>('DEFAULT_LNG', -35.7350)
    const cacheKey = `air:current:${resolvedLat}:${resolvedLng}`

    return this.cache.getOrSet(
      cacheKey,
      () => this.fetchAndNormalize(resolvedLat, resolvedLng),
      this.CACHE_TTL,
    )
  }

  private async fetchAndNormalize(lat: number, lng: number): Promise<AirQualityDto> {
    const start = Date.now()
    try {
      const raw = await this.http.getWithRetry<OpenAQResponse>(
        this.client,
        '/locations',
        { coordinates: `${lat},${lng}`, radius: 50_000, limit: 5, order_by: 'distance' },
      )

      const latencyMs = Date.now() - start

      if (!raw.results.length) {
        this.logger.warn('OpenAQ: no stations found, returning fallback values')
        return this.fallbackReading(lat, lng)
      }

      const normalized = this.normalize(raw.results[0]!, lat, lng)

      await this.persist(normalized, raw, latencyMs)

      return normalized
    } catch (err) {
      this.logger.error('OpenAQ fetch failed, attempting fallback', err)
      await this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
      }).catch(() => null)
      return this.fallbackReading(lat, lng)
    }
  }

  private normalize(location: OpenAQLocation, lat: number, lng: number): AirQualityDto {
    const getValue = (paramName: string): number => {
      const sensor = location.sensors.find((s) =>
        s.parameter.name.toLowerCase().includes(paramName.toLowerCase()),
      )
      return sensor?.latest.value ?? 0
    }

    const pm25 = getValue('pm25')
    const aqi = calcAqi(pm25)

    return {
      aqi,
      category: getCategory(aqi),
      pm25,
      pm10: getValue('pm10'),
      o3: getValue('o3'),
      no2: getValue('no2'),
      so2: getValue('so2'),
      co: getValue('co'),
      stationName: location.name,
      location: { lat, lng, city: 'Maceió', state: 'AL', country: 'BR' },
      updatedAt: new Date().toISOString(),
    }
  }

  private fallbackReading(lat: number, lng: number): AirQualityDto {
    return {
      aqi: 0, category: 'unknown', pm25: 0, pm10: 0, o3: 0, no2: 0, so2: 0, co: 0,
      stationName: 'Dados indisponíveis',
      location: { lat, lng, city: 'Maceió', state: 'AL', country: 'BR' },
      updatedAt: new Date().toISOString(),
    }
  }

  private async persist(dto: AirQualityDto, raw: OpenAQResponse, latencyMs: number): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.airQualityReading.create({
        data: {
          sourceId: this.SOURCE_ID,
          stationName: dto.stationName,
          lat: dto.location.lat,
          lng: dto.location.lng,
          city: dto.location.city,
          aqi: dto.aqi,
          category: dto.category,
          pm25: dto.pm25,
          pm10: dto.pm10,
          o3: dto.o3,
          no2: dto.no2,
          so2: dto.so2,
          co: dto.co,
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
