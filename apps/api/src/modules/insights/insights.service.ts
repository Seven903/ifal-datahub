import { Injectable, Logger } from '@nestjs/common'
import { InsightType, SeverityLevel } from '../../common/enums'
import { PrismaService } from '../../prisma/prisma.service'
import { CacheService } from '../../common/cache.service'
import { WeatherService } from '../weather/weather.service'
import { AirQualityService } from '../air-quality/air-quality.service'

export interface InsightDto {
  id: string
  type: string
  title: string
  description: string
  severity: string
  confidence: number
  relatedEntities: string[]
  generatedAt: string
}

// ─── Internal shape — explicit interface avoids TS literal narrowing ──

interface GeneratedInsight {
  type: InsightType
  title: string
  description: string
  severity: SeverityLevel
  confidence: number
  relatedEntities: string[]
}

// ─── Stats helpers ─────────────────────────────────────────

function mean(arr: number[]): number {
  return arr.length ? arr.reduce((s: number, v: number) => s + v, 0) / arr.length : 0
}

function stdDev(arr: number[]): number {
  const m = mean(arr)
  return Math.sqrt(mean(arr.map((v: number) => (v - m) ** 2)))
}

function pearsonR(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length)
  if (n < 2) return 0
  const xSlice = xs.slice(0, n)
  const ySlice = ys.slice(0, n)
  const mx = mean(xSlice)
  const my = mean(ySlice)
  const num = xSlice.reduce((s: number, x: number, i: number) => s + (x - mx) * ((ySlice[i] ?? 0) - my), 0)
  const denom = Math.sqrt(
    xSlice.reduce((s: number, x: number) => s + (x - mx) ** 2, 0) *
    ySlice.reduce((s: number, y: number) => s + (y - my) ** 2, 0),
  )
  return denom === 0 ? 0 : num / denom
}

function isAnomaly(value: number, historical: number[], thresholdSigma = 2): boolean {
  if (historical.length < 5) return false
  const m = mean(historical)
  const sd = stdDev(historical)
  return Math.abs(value - m) > thresholdSigma * sd
}

// ─── Service ───────────────────────────────────────────────

@Injectable()
export class InsightsService {
  private readonly logger = new Logger(InsightsService.name)
  private readonly CACHE_TTL = 1_800

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly weather: WeatherService,
    private readonly airQuality: AirQualityService,
  ) {}

  async getAll(): Promise<InsightDto[]> {
    return this.cache.getOrSet('insights:all', () => this.fetchFromDb(), this.CACHE_TTL)
  }

  async generate(): Promise<number> {
    const insights: GeneratedInsight[] = []

    try {
      const [a, b, c] = await Promise.all([
        this.detectWeatherTrafficCorrelation(),
        this.detectAqiAnomaly(),
        this.detectTemperatureTrend(),
      ])
      insights.push(...a, ...b, ...c)
    } catch (err) {
      this.logger.error('Insight generation error', err)
    }

    let saved = 0
    for (const ins of insights) {
      await this.prisma.insight.create({
        data: { ...ins, expiresAt: new Date(Date.now() + 24 * 3_600_000) },
      })
      saved++
    }

    await this.cache.del('insights:all')
    this.logger.log(`Generated ${saved} new insights`)
    return saved
  }

  // ─── Correlation detector ─────────────────────────────────

  private async detectWeatherTrafficCorrelation(): Promise<GeneratedInsight[]> {
    const since = new Date(Date.now() - 30 * 86_400_000)

    const [snapshots, incidents] = await Promise.all([
      this.prisma.weatherSnapshot.findMany({
        where: { collectedAt: { gte: since } },
        orderBy: { collectedAt: 'asc' },
        take: 720,
      }),
      this.prisma.trafficIncident.findMany({
        where: { startedAt: { gte: since } },
        orderBy: { startedAt: 'asc' },
      }),
    ])

    if (snapshots.length < 10 || incidents.length < 5) return []

    const byDay = new Map<string, { precipitation: number; incidents: number }>()
    for (const s of snapshots) {
      const day = s.collectedAt.toISOString().slice(0, 10)
      const prev = byDay.get(day) ?? { precipitation: 0, incidents: 0 }
      prev.precipitation = Math.max(prev.precipitation, Number(s.precipitation ?? 0))
      byDay.set(day, prev)
    }
    for (const inc of incidents) {
      const day = inc.startedAt.toISOString().slice(0, 10)
      const prev = byDay.get(day) ?? { precipitation: 0, incidents: 0 }
      prev.incidents += 1
      byDay.set(day, prev)
    }

    const days = Array.from(byDay.values())
    const r = pearsonR(days.map((d) => d.precipitation), days.map((d) => d.incidents))
    if (Math.abs(r) < 0.3) return []

    const severity: SeverityLevel = r > 0.6 ? SeverityLevel.high : SeverityLevel.medium

    return [{
      type: InsightType.correlation,
      title: 'Correlação: chuva × incidentes de trânsito',
      description: `Nos últimos 30 dias, dias com maior precipitação apresentaram ${Math.round(Math.abs(r) * 100)}% mais incidentes de trânsito. Pearson r=${r.toFixed(2)}.`,
      severity,
      confidence: Math.min(Math.abs(r) + 0.1, 0.99),
      relatedEntities: ['open-meteo', 'waze'],
    }]
  }

  // ─── Anomaly detector ─────────────────────────────────────

  private async detectAqiAnomaly(): Promise<GeneratedInsight[]> {
    const readings = await this.prisma.airQualityReading.findMany({
      orderBy: { collectedAt: 'desc' },
      take: 60,
    })
    if (readings.length < 10) return []

    const recent = readings[0]
    if (!recent) return []

    const historical = readings.slice(1).map((r: { aqi: number }) => r.aqi)
    if (!isAnomaly(recent.aqi, historical)) return []

    const histMean = mean(historical)
    const pct = Math.round(Math.abs(recent.aqi - histMean) / histMean * 100)
    const better = recent.aqi < histMean
    const severity: SeverityLevel = better ? SeverityLevel.info : SeverityLevel.medium

    return [{
      type: InsightType.anomaly,
      title: `Anomalia no IQA: ${better ? 'abaixo' : 'acima'} da média histórica`,
      description: `IQA atual (${recent.aqi}) está ${pct}% ${better ? 'abaixo' : 'acima'} da média de ${histMean.toFixed(0)}. ${better ? 'Possível influência de ventos oceânicos.' : 'Verificar fontes de poluição locais.'}`,
      severity,
      confidence: Math.min(0.65 + pct / 200, 0.95),
      relatedEntities: ['openaq'],
    }]
  }

  // ─── Trend detector ───────────────────────────────────────

  private async detectTemperatureTrend(): Promise<GeneratedInsight[]> {
    const snapshots = await this.prisma.weatherSnapshot.findMany({
      where: {
        temperature: { not: null },
        collectedAt: { gte: new Date(Date.now() - 28 * 86_400_000) },
      },
      orderBy: { collectedAt: 'asc' },
      take: 200,
    })
    if (snapshots.length < 20) return []

    const temps = snapshots.map((s: { temperature: unknown }) => Number(s.temperature))
    const xs = snapshots.map((_: unknown, i: number) => i)
    const mx = mean(xs), my = mean(temps)
    const num = xs.reduce((s: number, x: number, i: number) => s + (x - mx) * ((temps[i] ?? 0) - my), 0)
    const denom = xs.reduce((s: number, x: number) => s + (x - mx) ** 2, 0)
    const slopePerDay = denom !== 0 ? (num / denom) * 96 : 0 // 96 snapshots/day at 15min

    if (Math.abs(slopePerDay) < 0.1) return []

    const severity: SeverityLevel =
      Math.abs(slopePerDay) > 0.5 ? SeverityLevel.medium : SeverityLevel.info

    return [{
      type: InsightType.trend,
      title: `Temperatura ${slopePerDay > 0 ? 'em alta' : 'em queda'} nas últimas 4 semanas`,
      description: `Variação de ${slopePerDay > 0 ? '+' : ''}${slopePerDay.toFixed(2)}°C/dia nas últimas 4 semanas. ${Math.abs(slopePerDay) > 0.3 ? 'Atenção para ondas de calor.' : ''}`,
      severity,
      confidence: Math.min(0.7 + Math.abs(slopePerDay) / 5, 0.95),
      relatedEntities: ['open-meteo'],
    }]
  }

  private async fetchFromDb(): Promise<InsightDto[]> {
    const records = await this.prisma.insight.findMany({
      where: { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      orderBy: { generatedAt: 'desc' },
      take: 20,
    })
    return records.map((r: {
      id: string; type: string; title: string; description: string
      severity: string; confidence: unknown; relatedEntities: string[]; generatedAt: Date
    }) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      description: r.description,
      severity: r.severity,
      confidence: Number(r.confidence),
      relatedEntities: r.relatedEntities,
      generatedAt: r.generatedAt.toISOString(),
    }))
  }
}
