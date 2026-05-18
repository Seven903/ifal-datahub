import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { AlertCategory, AlertType, SeverityLevel } from '../../common/enums'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'
import { PrismaService } from '../../prisma/prisma.service'

// ─── INMET alert shape ─────────────────────────────────────

interface InmetAlert {
  id: string
  event: string
  severity: string
  description: string
  inicio: string
  fim?: string
  status: string
  area?: { nome: string }
}

// ─── Normalized DTO ────────────────────────────────────────

export interface AlertDto {
  id: string
  type: string
  category: string
  title: string
  description: string
  severity: string
  affectedArea?: string
  source: string
  sourceUrl?: string
  startTime: string
  endTime?: string
  isActive: boolean
}

export interface AlertFiltersDto {
  category?: string
  severity?: string
  isActive?: boolean
  limit?: number
  offset?: number
}

// ─── Severity mapping ──────────────────────────────────────

function mapInmetSeverity(sev: string): SeverityLevel {
  const s = sev.toLowerCase()
  if (s.includes('extremo') || s.includes('grande perigo')) return SeverityLevel.critical
  if (s.includes('grande') || s.includes('alto')) return SeverityLevel.high
  if (s.includes('moderado') || s.includes('perigo')) return SeverityLevel.medium
  if (s.includes('observação') || s.includes('baixo')) return SeverityLevel.low
  return SeverityLevel.info
}

// ─── Service ───────────────────────────────────────────────

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name)
  private readonly inmetClient: AxiosInstance
  private readonly CACHE_TTL = 1_800 // 30 min
  private readonly SOURCE_ID = 'inmet'

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
    private readonly cache: CacheService,
    private readonly prisma: PrismaService,
  ) {
    this.inmetClient = this.http.createClient({
      baseURL: this.config.get<string>('INMET_BASE_URL', 'https://apitempo.inmet.gov.br'),
      timeoutMs: 12_000,
    })
  }

  async findAll(filters: AlertFiltersDto = {}): Promise<AlertDto[]> {
    const { category, severity, isActive = true, limit = 50, offset = 0 } = filters
    const cacheKey = `alerts:list:${JSON.stringify(filters)}`

    return this.cache.getOrSet(
      cacheKey,
      async () => {
        const records = await this.prisma.alert.findMany({
          where: {
            ...(isActive !== undefined && { isActive }),
            ...(category && { category: category as AlertCategory }),
            ...(severity && { severity: severity as SeverityLevel }),
          },
          orderBy: { startedAt: 'desc' },
          take: limit,
          skip: offset,
        })
        return records.map(this.toDto)
      },
      60, // short cache for DB queries
    )
  }

  async findById(id: string): Promise<AlertDto | null> {
    const record = await this.prisma.alert.findUnique({ where: { id } })
    return record ? this.toDto(record) : null
  }

  async syncFromInmet(): Promise<number> {
    const start = Date.now()
    try {
      const raw = await this.http.getWithRetry<InmetAlert[]>(
        this.inmetClient,
        '/alertas',
      )

      const latencyMs = Date.now() - start
      let inserted = 0

      for (const item of raw) {
        const existing = await this.prisma.alert.findFirst({
          where: { externalId: item.id },
        })
        if (existing) continue

        await this.prisma.alert.create({
          data: {
            externalId: item.id,
            type: AlertType.weather_event,
            category: AlertCategory.weather,
            title: item.event,
            description: item.description,
            severity: mapInmetSeverity(item.severity),
            affectedArea: item.area?.nome,
            sourceId: this.SOURCE_ID,
            sourceName: 'INMET',
            sourceUrl: 'https://alertas2.inmet.gov.br',
            isActive: item.status === 'Ativo',
            startedAt: new Date(item.inicio),
            estimatedEndAt: item.fim ? new Date(item.fim) : undefined,
          },
        })
        inserted++
      }

      await this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null },
      })

      // Invalidate list cache after sync
      await this.cache.delPattern('alerts:list:*')

      this.logger.log(`INMET sync: ${inserted} new alerts`)
      return inserted
    } catch (err) {
      await this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
      }).catch(() => null)
      throw err
    }
  }

  async deactivateExpired(): Promise<number> {
    const result = await this.prisma.alert.updateMany({
      where: {
        isActive: true,
        estimatedEndAt: { lt: new Date() },
      },
      data: { isActive: false, endedAt: new Date() },
    })
    return result.count
  }

  private toDto(record: {
    id: string; type: AlertType; category: AlertCategory; title: string
    description: string | null; severity: SeverityLevel; affectedArea: string | null
    sourceName: string; sourceUrl: string | null; startedAt: Date
    estimatedEndAt: Date | null; isActive: boolean
  }): AlertDto {
    return {
      id: record.id,
      type: record.type,
      category: record.category,
      title: record.title,
      description: record.description ?? '',
      severity: record.severity,
      affectedArea: record.affectedArea ?? undefined,
      source: record.sourceName,
      sourceUrl: record.sourceUrl ?? undefined,
      startTime: record.startedAt.toISOString(),
      endTime: record.estimatedEndAt?.toISOString(),
      isActive: record.isActive,
    }
  }
}
