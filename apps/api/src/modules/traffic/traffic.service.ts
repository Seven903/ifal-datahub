import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { SeverityLevel } from '../../common/enums'
import type { AxiosInstance } from 'axios'
import { HttpClientService } from '../../common/http-client.service'
import { CacheService } from '../../common/cache.service'
import { PrismaService } from '../../prisma/prisma.service'

// ─── Waze response types ───────────────────────────────────

interface WazeAlert {
  uuid: string
  type: string
  subtype?: string
  description?: string
  street?: string
  roadType?: number
  location: { x: number; y: number }
  severity?: number
  delay?: number
  length?: number
  startTime?: number
  endTime?: number
}

interface WazeResponse {
  alerts?: WazeAlert[]
  jams?: Array<{
    uuid: string
    street?: string
    segments?: unknown[]
    speed: number
    speedKMH: number
    length: number
    delay: number
    level: number
    line?: Array<{ x: number; y: number }>
  }>
}

// ─── Normalized DTO ────────────────────────────────────────

export interface TrafficIncidentDto {
  id: string
  type: string
  title: string
  description: string
  severity: string
  location?: { lat: number; lng: number; city: string; state: string; country: string }
  affectedRoads: string[]
  delayMinutes?: number
  lengthKm?: number
  source: string
  startTime: string
  estimatedEndTime?: string
  isActive: boolean
}

// ─── Helpers ───────────────────────────────────────────────

const WAZE_TYPE_LABELS: Record<string, string> = {
  ACCIDENT: 'Acidente',
  JAM: 'Congestionamento',
  ROAD_CLOSED: 'Via interditada',
  HAZARD: 'Perigo na pista',
  CONSTRUCTION: 'Obras',
}

function wazeSeverityToEnum(level: number): SeverityLevel {
  if (level >= 4) return SeverityLevel.critical
  if (level >= 3) return SeverityLevel.high
  if (level >= 2) return SeverityLevel.medium
  return SeverityLevel.low
}

// ─── Service ───────────────────────────────────────────────

@Injectable()
export class TrafficService {
  private readonly logger = new Logger(TrafficService.name)
  private readonly wazeClient: AxiosInstance
  private readonly CACHE_TTL = 300 // 5 min
  private readonly SOURCE_ID = 'waze'

  // Maceió bounding box
  private readonly BBOX = {
    top: -9.55, bottom: -9.75, left: -35.85, right: -35.65,
  }

  constructor(
    private readonly config: ConfigService,
    private readonly http: HttpClientService,
    private readonly cache: CacheService,
    private readonly prisma: PrismaService,
  ) {
    this.wazeClient = this.http.createClient({
      baseURL: 'https://www.waze.com',
      timeoutMs: 10_000,
      headers: { 'Referer': 'https://www.waze.com/live-map' },
    })
  }

  async getIncidents(): Promise<TrafficIncidentDto[]> {
    return this.cache.getOrSet(
      'traffic:incidents',
      () => this.fetchFromWaze(),
      this.CACHE_TTL,
    )
  }

  async getActiveFromDb(): Promise<TrafficIncidentDto[]> {
    const records = await this.prisma.trafficIncident.findMany({
      where: { isActive: true },
      orderBy: { startedAt: 'desc' },
      take: 50,
    })
    return records.map((r: {
      id: string; type: string; title: string; description: string | null
      severity: string; lat: unknown; lng: unknown; city: string | null
      affectedRoads: string[]; delayMinutes: number | null; lengthKm: unknown
      startedAt: Date; estimatedEndAt: Date | null; isActive: boolean
    }) => ({
      id: r.id,
      type: r.type,
      title: r.title,
      description: r.description ?? '',
      severity: r.severity,
      location: r.lat && r.lng
        ? { lat: Number(r.lat), lng: Number(r.lng), city: r.city ?? 'Maceió', state: 'AL', country: 'BR' }
        : undefined,
      affectedRoads: r.affectedRoads,
      delayMinutes: r.delayMinutes ?? undefined,
      lengthKm: r.lengthKm ? Number(r.lengthKm) : undefined,
      source: 'Waze for Cities',
      startTime: r.startedAt.toISOString(),
      estimatedEndTime: r.estimatedEndAt?.toISOString(),
      isActive: r.isActive,
    }))
  }

  private async fetchFromWaze(): Promise<TrafficIncidentDto[]> {
    const start = Date.now()
    try {
      const { top, bottom, left, right } = this.BBOX
      const raw = await this.http.getWithRetry<WazeResponse>(
        this.wazeClient,
        '/row-Tilesv3/tiles',
        {
          top, bottom, left, right,
          types: 'alerts,traffic',
          zoom: 13,
        },
      )

      const latencyMs = Date.now() - start
      const incidents = this.normalize(raw)

      // Upsert to DB asynchronously
      this.upsertIncidents(incidents).catch((e) =>
        this.logger.warn('Failed to persist traffic incidents', e),
      )

      await this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'online', lastSuccessAt: new Date(), latencyMs, lastError: null, lastErrorAt: null },
      })

      return incidents
    } catch (err) {
      this.logger.error('Waze fetch failed, falling back to DB', err)
      await this.prisma.dataSource.update({
        where: { id: this.SOURCE_ID },
        data: { status: 'degraded', lastErrorAt: new Date(), lastError: String(err) },
      }).catch(() => null)
      return this.getActiveFromDb()
    }
  }

  private normalize(raw: WazeResponse): TrafficIncidentDto[] {
    const alerts = (raw.alerts ?? []).map((a): TrafficIncidentDto => ({
      id: a.uuid,
      type: a.type,
      title: `${WAZE_TYPE_LABELS[a.type] ?? a.type}${a.street ? ` – ${a.street}` : ''}`,
      description: a.description ?? '',
      severity: wazeSeverityToEnum(a.severity ?? 1),
      location: { lat: a.location.y, lng: a.location.x, city: 'Maceió', state: 'AL', country: 'BR' },
      affectedRoads: a.street ? [a.street] : [],
      delayMinutes: a.delay ? Math.round(a.delay / 60) : undefined,
      source: 'Waze for Cities',
      startTime: a.startTime ? new Date(a.startTime).toISOString() : new Date().toISOString(),
      estimatedEndTime: a.endTime ? new Date(a.endTime).toISOString() : undefined,
      isActive: true,
    }))

    const jams = (raw.jams ?? []).map((j): TrafficIncidentDto => ({
      id: j.uuid,
      type: 'JAM',
      title: `Congestionamento${j.street ? ` – ${j.street}` : ''}`,
      description: `Velocidade: ${j.speedKMH} km/h · Nível ${j.level}`,
      severity: wazeSeverityToEnum(j.level),
      affectedRoads: j.street ? [j.street] : [],
      delayMinutes: Math.round(j.delay / 60),
      lengthKm: j.length / 1000,
      source: 'Waze for Cities',
      startTime: new Date().toISOString(),
      isActive: true,
    }))

    return [...alerts, ...jams]
  }

  private async upsertIncidents(incidents: TrafficIncidentDto[]): Promise<void> {
    for (const inc of incidents.slice(0, 20)) {
      await this.prisma.trafficIncident.upsert({
        where: { externalId: inc.id },
        create: {
          externalId: inc.id,
          sourceId: this.SOURCE_ID,
          type: inc.type,
          title: inc.title,
          description: inc.description,
          severity: inc.severity as SeverityLevel,
          lat: inc.location?.lat,
          lng: inc.location?.lng,
          city: inc.location?.city,
          affectedRoads: inc.affectedRoads,
          delayMinutes: inc.delayMinutes,
          lengthKm: inc.lengthKm,
          isActive: true,
          startedAt: new Date(inc.startTime),
          estimatedEndAt: inc.estimatedEndTime ? new Date(inc.estimatedEndTime) : undefined,
        },
        update: {
          isActive: true,
          delayMinutes: inc.delayMinutes,
          updatedAt: new Date(),
        },
      }).catch(() => null) // skip individual failures
    }
  }
}
