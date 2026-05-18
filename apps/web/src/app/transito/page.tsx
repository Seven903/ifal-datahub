import { Car, Clock, AlertTriangle, Navigation } from 'lucide-react'
import { Card, CardHeader, Badge, SectionHeader, KpiCard, SeverityBadge } from '@/components/ui'
import { MOCK_TRAFFIC_INCIDENTS } from '@/lib/mock/data'
import { formatRelative, TRAFFIC_LEVEL_CONFIG } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Trânsito' }

const TYPE_LABELS = {
  congestion: 'Congestionamento',
  accident: 'Acidente',
  construction: 'Obras',
  event: 'Evento',
  closure: 'Interdição',
} as const

export default function TransitoPage() {
  const incidents = MOCK_TRAFFIC_INCIDENTS
  const active = incidents.filter((i) => !i.estimatedEndTime || new Date(i.estimatedEndTime) > new Date())
  const totalDelayMin = active.reduce((sum, i) => sum + (i.delayMinutes ?? 0), 0)
  const avgDelay = active.length ? Math.round(totalDelayMin / active.length) : 0

  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <SectionHeader
        title="Trânsito"
        subtitle="Waze for Cities + PRF + SMTT · Maceió e região metropolitana"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard
          label="Ocorrências Ativas"
          value={active.length}
          icon={<Car size={14} className="text-warning" />}
          iconBg="bg-warning/10"
          valueColor="text-warning"
        />
        <KpiCard
          label="Atraso Médio"
          value={`${avgDelay} min`}
          icon={<Clock size={14} className="text-info" />}
          iconBg="bg-info/10"
          valueColor="text-info"
        />
        <KpiCard
          label="Acidentes"
          value={incidents.filter((i) => i.type === 'accident').length}
          icon={<AlertTriangle size={14} className="text-danger" />}
          iconBg="bg-danger/10"
          valueColor="text-danger"
        />
        <KpiCard
          label="Vias Afetadas"
          value={new Set(incidents.flatMap((i) => i.affectedRoads)).size}
          icon={<Navigation size={14} className="text-brand" />}
          iconBg="bg-brand-dim"
          valueColor="text-brand"
        />
      </div>

      {/* Incident list */}
      <Card>
        <CardHeader
          title="Ocorrências em Tempo Real"
          subtitle="Atualizadas a cada 5 minutos"
          badge={<Badge variant="warning" dot>{active.length} ativas</Badge>}
        />
        <div className="divide-y divide-surface-border">
          {incidents.map((incident) => (
            <article key={incident.id} className="px-4 py-4 transition-colors hover:bg-surface-panel">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-2xs font-semibold uppercase tracking-wide text-tertiary">
                      {TYPE_LABELS[incident.type]}
                    </span>
                    <SeverityBadge severity={incident.severity} />
                  </div>
                  <h3 className="mt-1 text-sm font-medium text-primary">{incident.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-secondary">{incident.description}</p>

                  {/* Affected roads */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {incident.affectedRoads.map((road) => (
                      <span
                        key={road}
                        className="rounded bg-surface-panel px-1.5 py-0.5 text-2xs text-secondary"
                      >
                        {road}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Stats */}
                <div className="flex-shrink-0 text-right">
                  {incident.delayMinutes !== undefined && (
                    <p className="text-sm font-semibold text-warning">+{incident.delayMinutes} min</p>
                  )}
                  {incident.lengthKm !== undefined && (
                    <p className="text-xs text-secondary">{incident.lengthKm} km</p>
                  )}
                  <p className="mt-1 text-2xs text-tertiary">{formatRelative(incident.startTime)}</p>
                  <p className="text-2xs text-tertiary">{incident.source}</p>
                </div>
              </div>

              {incident.estimatedEndTime && (
                <p className="mt-2 text-2xs text-tertiary">
                  Previsão de encerramento:{' '}
                  <span className="text-secondary">{formatRelative(incident.estimatedEndTime)}</span>
                </p>
              )}
            </article>
          ))}
        </div>
      </Card>

      {/* Traffic level legend */}
      <Card className="p-4">
        <p className="mb-3 text-sm font-semibold text-primary">Legenda · Nível de Trânsito</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.entries(TRAFFIC_LEVEL_CONFIG) as [string, { label: string; color: string }][]).map(([key, cfg]) => (
            <div key={key} className="flex items-center gap-2 rounded-lg bg-surface-panel p-2.5">
              <div className="h-3 w-3 rounded-full" style={{ background: cfg.color }} />
              <span className="text-xs text-secondary">{cfg.label}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
