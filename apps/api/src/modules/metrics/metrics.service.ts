import { Injectable, OnModuleInit } from '@nestjs/common'
import {
  Registry,
  Counter,
  Gauge,
  Histogram,
  collectDefaultMetrics,
} from 'prom-client'

@Injectable()
export class MetricsService implements OnModuleInit {
  readonly registry = new Registry()

  // ── HTTP ──────────────────────────────────────────────────
  readonly httpRequestsTotal = new Counter({
    name: 'http_requests_total',
    help: 'Total de requisições HTTP',
    labelNames: ['method', 'route', 'status_code'],
    registers: [this.registry],
  })

  readonly httpDurationSeconds = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duração das requisições HTTP em segundos',
    labelNames: ['method', 'route'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [this.registry],
  })

  // ── API externa ───────────────────────────────────────────
  readonly externalApiCallsTotal = new Counter({
    name: 'external_api_calls_total',
    help: 'Total de chamadas a APIs externas',
    labelNames: ['source', 'status'],
    registers: [this.registry],
  })

  readonly externalApiDuration = new Histogram({
    name: 'external_api_duration_seconds',
    help: 'Duração das chamadas a APIs externas',
    labelNames: ['source'],
    buckets: [0.1, 0.5, 1, 2, 5, 10, 15],
    registers: [this.registry],
  })

  // ── Cache ─────────────────────────────────────────────────
  readonly cacheHitsTotal = new Counter({
    name: 'cache_hits_total',
    help: 'Total de cache hits',
    labelNames: ['key_prefix'],
    registers: [this.registry],
  })

  readonly cacheMissesTotal = new Counter({
    name: 'cache_misses_total',
    help: 'Total de cache misses',
    labelNames: ['key_prefix'],
    registers: [this.registry],
  })

  // ── Alertas ───────────────────────────────────────────────
  readonly activeAlertsGauge = new Gauge({
    name: 'active_alerts_total',
    help: 'Total de alertas ativos por categoria',
    labelNames: ['category', 'severity'],
    registers: [this.registry],
  })

  readonly alertsCreatedTotal = new Counter({
    name: 'alerts_created_total',
    help: 'Total de alertas criados',
    labelNames: ['category', 'severity'],
    registers: [this.registry],
  })

  // ── Coleta de dados ───────────────────────────────────────
  readonly collectJobsTotal = new Counter({
    name: 'collect_jobs_total',
    help: 'Total de jobs de coleta executados',
    labelNames: ['job_name', 'status'],
    registers: [this.registry],
  })

  readonly collectJobDuration = new Histogram({
    name: 'collect_job_duration_seconds',
    help: 'Duração dos jobs de coleta',
    labelNames: ['job_name'],
    buckets: [0.5, 1, 2, 5, 10, 30, 60],
    registers: [this.registry],
  })

  // ── Notificações push ─────────────────────────────────────
  readonly pushNotificationsSentTotal = new Counter({
    name: 'push_notifications_sent_total',
    help: 'Total de notificações push enviadas',
    labelNames: ['status', 'alert_category'],
    registers: [this.registry],
  })

  readonly pushSubscriptionsGauge = new Gauge({
    name: 'push_subscriptions_active',
    help: 'Total de subscriptions push ativas',
    registers: [this.registry],
  })

  // ── Data sources ──────────────────────────────────────────
  readonly dataSourceStatusGauge = new Gauge({
    name: 'data_source_status',
    help: 'Status das fontes de dados (1=online, 0.5=degraded, 0=offline)',
    labelNames: ['source_id'],
    registers: [this.registry],
  })

  readonly dataSourceLatencyGauge = new Gauge({
    name: 'data_source_latency_ms',
    help: 'Latência das fontes de dados em ms',
    labelNames: ['source_id'],
    registers: [this.registry],
  })

  onModuleInit() {
    // Node.js default metrics: memory, CPU, event loop lag, GC
    collectDefaultMetrics({ register: this.registry })
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics()
  }

  // ── Helpers ───────────────────────────────────────────────

  updateDataSourceStatus(sourceId: string, status: string, latencyMs?: number) {
    const value = status === 'online' ? 1 : status === 'degraded' ? 0.5 : 0
    this.dataSourceStatusGauge.set({ source_id: sourceId }, value)
    if (latencyMs !== undefined) {
      this.dataSourceLatencyGauge.set({ source_id: sourceId }, latencyMs)
    }
  }

  recordExternalApiCall(source: string, status: 'success' | 'error', durationMs: number) {
    this.externalApiCallsTotal.inc({ source, status })
    this.externalApiDuration.observe({ source }, durationMs / 1000)
  }

  recordCollectJob(jobName: string, status: 'success' | 'error', durationMs: number) {
    this.collectJobsTotal.inc({ job_name: jobName, status })
    this.collectJobDuration.observe({ job_name: jobName }, durationMs / 1000)
  }
}
