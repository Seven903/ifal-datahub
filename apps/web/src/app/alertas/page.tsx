import { Card, CardHeader, Badge, SectionHeader, EmptyState } from '@/components/ui'
import { AlertList } from '@/components/alerts/AlertList'
import { MOCK_ALERTS } from '@/lib/mock/data'
import type { Metadata } from 'next'
import type { AlertCategory, Severity } from '@/types'

export const metadata: Metadata = { title: 'Alertas' }

const CATEGORY_LABELS: Record<AlertCategory, string> = {
  weather: 'Clima',
  traffic: 'Trânsito',
  transport: 'Transporte',
  urban: 'Urbano',
  environment: 'Ambiente',
  system: 'Sistema',
}

export default function AlertasPage() {
  const activeAlerts = MOCK_ALERTS.filter((a) => a.isActive)
  const criticalAlerts = activeAlerts.filter((a) => a.severity === 'critical' || a.severity === 'high')

  const byCategory = (Object.keys(CATEGORY_LABELS) as AlertCategory[]).map((cat) => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    alerts: activeAlerts.filter((a) => a.category === cat),
  })).filter((g) => g.alerts.length > 0)

  return (
    <div className="mx-auto max-w-screen-2xl space-y-5">
      <SectionHeader
        title="Alertas"
        subtitle={`${activeAlerts.length} alertas ativos · Maceió e região`}
      />

      {/* Critical banner */}
      {criticalAlerts.length > 0 && (
        <div className="rounded-xl border border-danger/30 bg-danger/8 p-4">
          <p className="mb-2 text-sm font-semibold text-danger">
            ⚠ {criticalAlerts.length} alerta{criticalAlerts.length > 1 ? 's' : ''} crítico{criticalAlerts.length > 1 ? 's' : ''} ativo{criticalAlerts.length > 1 ? 's' : ''}
          </p>
          <div className="space-y-1">
            {criticalAlerts.map((a) => (
              <p key={a.id} className="text-xs text-danger/80">• {a.title}</p>
            ))}
          </div>
        </div>
      )}

      {/* Grouped by category */}
      {byCategory.map(({ category, label, alerts }) => (
        <Card key={category}>
          <CardHeader
            title={label}
            badge={<Badge variant={alerts.some((a) => a.severity === 'critical') ? 'danger' : 'warning'}>{alerts.length}</Badge>}
          />
          <AlertList alerts={alerts} />
        </Card>
      ))}

      {activeAlerts.length === 0 && (
        <EmptyState
          title="Nenhum alerta ativo"
          description="Todas as condições monitoradas estão dentro dos limites normais."
        />
      )}
    </div>
  )
}
