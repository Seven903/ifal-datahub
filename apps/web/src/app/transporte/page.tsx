import { Bus, Clock, AlertCircle, CheckCircle2, XCircle } from 'lucide-react'
import { Card, CardHeader, Badge, SectionHeader, KpiCard } from '@/components/ui'
import { MOCK_TRANSPORT_LINES } from '@/lib/mock/data'
import { cn } from '@/lib/utils'
import type { Metadata } from 'next'
import type { TransportLine } from '@/types'

export const metadata: Metadata = { title: 'Transporte Público' }

const STATUS_CONFIG: Record<TransportLine['status'], {
  label: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  badgeVariant: 'brand' | 'warning' | 'danger' | 'default'
}> = {
  normal: { label: 'Normal', icon: CheckCircle2, badgeVariant: 'brand' },
  delayed: { label: 'Atrasado', icon: Clock, badgeVariant: 'warning' },
  suspended: { label: 'Suspenso', icon: XCircle, badgeVariant: 'danger' },
  modified: { label: 'Itinerário modificado', icon: AlertCircle, badgeVariant: 'warning' },
}

export default function TransportePage() {
  const lines = MOCK_TRANSPORT_LINES
  const normalCount = lines.filter((l) => l.status === 'normal').length
  const delayedCount = lines.filter((l) => l.status === 'delayed').length
  const suspendedCount = lines.filter((l) => l.status === 'suspended').length
  const totalDelay = lines.reduce((sum, l) => sum + l.averageDelayMinutes, 0)
  const avgDelay = delayedCount ? Math.round(totalDelay / delayedCount) : 0

  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <SectionHeader
        title="Transporte Público"
        subtitle="SMTT Maceió · Atualização a cada 10 minutos"
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard
          label="Linhas Monitoradas"
          value={lines.length}
          icon={<Bus size={14} className="text-info" />}
          iconBg="bg-info/10"
        />
        <KpiCard
          label="Operação Normal"
          value={normalCount}
          icon={<CheckCircle2 size={14} className="text-brand" />}
          iconBg="bg-brand-dim"
          valueColor="text-brand"
        />
        <KpiCard
          label="Com Atraso"
          value={delayedCount}
          icon={<Clock size={14} className="text-warning" />}
          iconBg="bg-warning/10"
          valueColor="text-warning"
        />
        <KpiCard
          label="Suspensas"
          value={suspendedCount}
          icon={<XCircle size={14} className="text-danger" />}
          iconBg="bg-danger/10"
          valueColor="text-danger"
        />
      </div>

      {/* Lines table */}
      <Card>
        <CardHeader
          title="Linhas de Ônibus"
          subtitle="Maceió e região"
          badge={<Badge variant="info">{lines.length} linhas</Badge>}
        />
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-border bg-surface-panel">
                {['Linha', 'Itinerário', 'Tipo', 'Status', 'Atraso Médio'].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-2.5 text-left text-2xs font-semibold uppercase tracking-wide text-tertiary"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {lines.map((line) => {
                const statusCfg = STATUS_CONFIG[line.status]
                const StatusIcon = statusCfg.icon
                return (
                  <tr key={line.id} className="transition-colors hover:bg-surface-panel">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="flex h-7 w-12 items-center justify-center rounded font-mono text-xs font-bold text-white"
                          style={{ background: line.color }}
                        >
                          {line.code}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium text-primary">{line.name}</p>
                      <p className="text-2xs text-tertiary">
                        {line.origin} → {line.destination}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs capitalize text-secondary">{line.type}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <StatusIcon
                          size={13}
                          className={cn(
                            line.status === 'normal' && 'text-brand',
                            line.status === 'delayed' && 'text-warning',
                            line.status === 'suspended' && 'text-danger',
                            line.status === 'modified' && 'text-warning',
                          )}
                        />
                        <Badge variant={statusCfg.badgeVariant}>{statusCfg.label}</Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {line.averageDelayMinutes > 0 ? (
                        <span className="font-mono text-xs text-warning">
                          +{line.averageDelayMinutes} min
                        </span>
                      ) : (
                        <span className="text-xs text-tertiary">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
