import { ExternalLink, RefreshCw } from 'lucide-react'
import { Card, CardHeader, Badge, SectionHeader } from '@/components/ui'
import { MOCK_DATA_SOURCES } from '@/lib/mock/data'
import { formatRelative, formatLatency } from '@/lib/utils'
import type { DataSourceStatus } from '@/types'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Fontes de Dados' }

const STATUS_MAP: Record<DataSourceStatus, { label: string; variant: 'brand' | 'warning' | 'danger' | 'default' }> = {
  online: { label: 'Online', variant: 'brand' },
  degraded: { label: 'Degradado', variant: 'warning' },
  offline: { label: 'Offline', variant: 'danger' },
  unknown: { label: 'Desconhecido', variant: 'default' },
}

export default function FontesPage() {
  const onlineCount = MOCK_DATA_SOURCES.filter((s) => s.status === 'online').length

  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <SectionHeader
        title="Fontes de Dados"
        subtitle={`${onlineCount}/${MOCK_DATA_SOURCES.length} fontes online · Atualização automática`}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {MOCK_DATA_SOURCES.map((source) => {
          const status = STATUS_MAP[source.status]
          return (
            <Card key={source.id} className="p-4">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-primary">{source.name}</h3>
                  <p className="text-xs text-secondary">{source.apiEndpoint}</p>
                </div>
                <Badge variant={status.variant} dot>{status.label}</Badge>
              </div>

              <div className="space-y-1.5">
                {source.latencyMs !== undefined && (
                  <div className="flex justify-between text-xs">
                    <span className="text-tertiary">Latência</span>
                    <span className={`font-mono font-medium ${source.status === 'degraded' ? 'text-warning' : 'text-secondary'}`}>
                      {formatLatency(source.latencyMs)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-xs">
                  <span className="text-tertiary">Cache TTL</span>
                  <span className="text-secondary">
                    {source.cacheTtlSeconds < 60
                      ? `${source.cacheTtlSeconds}s`
                      : source.cacheTtlSeconds < 3600
                      ? `${source.cacheTtlSeconds / 60}min`
                      : `${source.cacheTtlSeconds / 3600}h`}
                  </span>
                </div>
                {source.lastSuccessAt && (
                  <div className="flex justify-between text-xs">
                    <span className="text-tertiary">Última consulta</span>
                    <span className="text-secondary">{formatRelative(source.lastSuccessAt)}</span>
                  </div>
                )}
                {source.rateLimit && (
                  <div className="flex justify-between text-xs">
                    <span className="text-tertiary">Rate limit</span>
                    <span className="font-mono text-secondary">
                      {source.rateLimit.remaining}/{source.rateLimit.requestsPerHour}/h
                    </span>
                  </div>
                )}
                {source.lastError && (
                  <div className="mt-2 rounded-lg bg-danger/8 p-2">
                    <p className="text-2xs text-danger">{source.lastError}</p>
                  </div>
                )}
              </div>

              <div className="mt-3 flex gap-2 border-t border-surface-border pt-3">
                <a
                  href={source.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-2xs text-tertiary hover:text-primary"
                >
                  <ExternalLink size={10} /> Documentação
                </a>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
