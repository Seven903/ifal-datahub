'use client'

import { X, ExternalLink } from 'lucide-react'
import { formatRelative } from '@/lib/utils'
import { SeverityBadge } from '@/components/ui'
import { useAppStore } from '@/stores/app.store'
import type { Alert, AlertCategory } from '@/types'
import { cn } from '@/lib/utils'

const CATEGORY_LABEL: Record<AlertCategory, string> = {
  weather: 'Clima',
  traffic: 'Trânsito',
  transport: 'Transporte',
  urban: 'Urbano',
  environment: 'Ambiente',
  system: 'Sistema',
}

interface AlertItemProps {
  alert: Alert
  compact?: boolean
}

export function AlertItem({ alert, compact = false }: AlertItemProps) {
  const { dismissAlert } = useAppStore()

  const severityDot: Record<string, string> = {
    critical: '#FF6B6B',
    high: '#FF8C42',
    medium: '#FFB84D',
    low: '#4DA9FF',
    info: '#555450',
  }

  return (
    <article
      className={cn(
        'group flex items-start gap-3 border-b border-surface-border px-4 transition-colors last:border-0 hover:bg-surface-panel',
        compact ? 'py-2.5' : 'py-3',
      )}
    >
      {/* Severity dot */}
      <div
        className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full"
        style={{ background: severityDot[alert.severity] }}
        aria-label={`Severidade: ${alert.severity}`}
      />

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className={cn('font-medium text-primary', compact ? 'text-xs' : 'text-sm')}>
            {alert.title}
          </p>
          <div className="flex flex-shrink-0 items-center gap-1">
            <SeverityBadge severity={alert.severity} />
          </div>
        </div>

        {!compact && (
          <p className="mt-1 line-clamp-2 text-xs text-secondary">{alert.description}</p>
        )}

        <div className="mt-1.5 flex items-center gap-2 text-2xs text-tertiary">
          <span>{alert.source}</span>
          <span>·</span>
          <span>{formatRelative(alert.startTime)}</span>
          {alert.affectedArea && (
            <>
              <span>·</span>
              <span className="truncate">{alert.affectedArea}</span>
            </>
          )}
        </div>
      </div>

      {/* Actions (visible on hover) */}
      <div className="flex flex-shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
        {alert.sourceUrl && (
          <a
            href={alert.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-6 w-6 items-center justify-center rounded text-tertiary hover:text-primary"
            aria-label="Ver fonte"
          >
            <ExternalLink size={11} />
          </a>
        )}
        <button
          onClick={() => dismissAlert(alert.id)}
          className="flex h-6 w-6 items-center justify-center rounded text-tertiary hover:text-primary"
          aria-label="Dispensar alerta"
        >
          <X size={11} />
        </button>
      </div>
    </article>
  )
}

interface AlertListProps {
  alerts: Alert[]
  compact?: boolean
  maxItems?: number
}

export function AlertList({ alerts, compact, maxItems }: AlertListProps) {
  const visible = maxItems ? alerts.slice(0, maxItems) : alerts

  if (visible.length === 0) {
    return (
      <div className="flex items-center justify-center py-8 text-xs text-tertiary">
        Nenhum alerta ativo
      </div>
    )
  }

  return (
    <div role="list" aria-label="Lista de alertas">
      {visible.map((alert) => (
        <AlertItem key={alert.id} alert={alert} compact={compact} />
      ))}
    </div>
  )
}
