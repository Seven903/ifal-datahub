import {
  Cloud, Wind, Map, AlertTriangle, Car, Search, Bus, Droplet,
} from 'lucide-react'
import type { DataSource, DataSourceStatus } from '@/types'
import { cn, formatLatency } from '@/lib/utils'

const ICON_MAP: Record<string, React.ComponentType<{ size?: number }>> = {
  cloud: Cloud,
  wind: Wind,
  map: Map,
  'alert-triangle': AlertTriangle,
  car: Car,
  search: Search,
  bus: Bus,
  droplet: Droplet,
}

const STATUS_CONFIG: Record<DataSourceStatus, { label: string; dotColor: string; textColor: string }> = {
  online: { label: 'Online', dotColor: 'bg-brand', textColor: 'text-brand' },
  degraded: { label: 'Degradado', dotColor: 'bg-warning', textColor: 'text-warning' },
  offline: { label: 'Offline', dotColor: 'bg-danger', textColor: 'text-danger' },
  unknown: { label: 'Desconhecido', dotColor: 'bg-tertiary', textColor: 'text-tertiary' },
}

interface DataSourceItemProps {
  source: DataSource
  compact?: boolean
}

export function DataSourceItem({ source, compact = false }: DataSourceItemProps) {
  const IconComponent = ICON_MAP[source.icon] ?? Cloud
  const status = STATUS_CONFIG[source.status]

  return (
    <div className="flex items-center gap-3 rounded-xl border border-surface-border bg-surface-card px-3 py-2.5">
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-surface-panel text-secondary">
        <IconComponent size={15} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-primary">{source.name}</p>
        <div className="mt-0.5 flex items-center gap-1">
          <span className={cn('h-1.5 w-1.5 rounded-full', status.dotColor)} />
          <span className={cn('text-2xs', status.textColor)}>{status.label}</span>
          {!compact && source.cacheTtlSeconds && (
            <>
              <span className="text-2xs text-tertiary">·</span>
              <span className="text-2xs text-tertiary">
                cache {source.cacheTtlSeconds < 60
                  ? `${source.cacheTtlSeconds}s`
                  : source.cacheTtlSeconds < 3600
                  ? `${source.cacheTtlSeconds / 60}min`
                  : `${source.cacheTtlSeconds / 3600}h`}
              </span>
            </>
          )}
        </div>
      </div>

      {source.latencyMs !== undefined && (
        <p className={cn('flex-shrink-0 font-mono text-2xs', source.status === 'degraded' ? 'text-warning' : 'text-tertiary')}>
          {formatLatency(source.latencyMs)}
        </p>
      )}
    </div>
  )
}

export function DataSourcesGrid({ sources }: { sources: DataSource[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {sources.map((source) => (
        <DataSourceItem key={source.id} source={source} compact />
      ))}
    </div>
  )
}
