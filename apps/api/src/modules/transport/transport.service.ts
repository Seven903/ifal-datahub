import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { TransportStatus } from '../../common/enums'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'
import { PrismaService } from '../../prisma/prisma.service'

export interface TransportLineDto {
  id: string
  code: string
  name: string
  type: string
  origin?: string
  destination?: string
  color?: string
  status: string
  averageDelayMinutes: number
}

@Injectable()
export class TransportService {
  private readonly logger = new Logger(TransportService.name)
  private readonly smttClient: AxiosInstance
  private readonly CACHE_TTL = 600 // 10 min
  private readonly SOURCE_ID = 'smtt'

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
    private readonly cache: CacheService,
    private readonly prisma: PrismaService,
  ) {
    this.smttClient = this.http.createClient({
      baseURL: this.config.get<string>('SMTT_BASE_URL', 'http://api.smtt.mc.gov.br'),
      timeoutMs: 8_000,
    })
  }

  async getLines(): Promise<TransportLineDto[]> {
    return this.cache.getOrSet(
      'transport:lines',
      () => this.fetchLines(),
      this.CACHE_TTL,
    )
  }

  private async fetchLines(): Promise<TransportLineDto[]> {
    const start = Date.now()
    try {
      // SMTT API endpoint — returns lines array
      const raw = await this.http.getWithRetry<{ linhas: Array<{
        codigo: string; nome: string; origem: string; destino: string
        status: string; atraso_medio: number; cor?: string
      }> }>(this.smttClient, '/linhas')

      const latencyMs = Date.now() - start

      const lines = await Promise.all(
        raw.linhas.map(async (l) => {
          const status = this.mapStatus(l.status)
          const line = await this.prisma.transportLine.upsert({
            where: { code_type: { code: l.codigo, type: 'bus' } },
            create: {
              code: l.codigo, name: l.nome, type: 'bus',
              origin: l.origem, destination: l.destino,
              color: l.cor ?? '#4DA9FF',
              status, avgDelayMin: l.atraso_medio ?? 0,
              sourceId: this.SOURCE_ID,
            },
            update: { status, avgDelayMin: l.atraso_medio ?? 0 },
          })
          return this.toDto(line)
        }),
      )

      await this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null },
      })

      return lines
    } catch (err) {
      this.logger.warn('SMTT fetch failed, falling back to DB', err)
      await this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
      }).catch(() => null)
      return this.getFromDb()
    }
  }

  private async getFromDb(): Promise<TransportLineDto[]> {
    const records = await this.prisma.transportLine.findMany({ orderBy: { code: 'asc' } })
    return records.map(this.toDto)
  }

  private mapStatus(raw: string): TransportStatus {
    const s = (raw ?? '').toLowerCase()
    if (s.includes('normal') || s.includes('operando')) return TransportStatus.normal
    if (s.includes('atra')) return TransportStatus.delayed
    if (s.includes('suspens') || s.includes('cancel')) return TransportStatus.suspended
    if (s.includes('modif') || s.includes('desvi')) return TransportStatus.modified
    return TransportStatus.normal
  }

  private toDto(r: {
    id: string; code: string; name: string; type: string
    origin: string | null; destination: string | null; color: string | null
    status: TransportStatus; avgDelayMin: number
  }): TransportLineDto {
    return {
      id: r.id, code: r.code, name: r.name, type: r.type,
      origin: r.origin ?? undefined, destination: r.destination ?? undefined,
      color: r.color ?? undefined, status: r.status,
      averageDelayMinutes: r.avgDelayMin,
    }
  }
}
