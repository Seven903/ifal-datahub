import { Lightbulb, TrendingUp, GitMerge, Zap } from 'lucide-react'
import type { Insight } from '@/types'
import { cn, formatRelative, getSeverityConfig } from '@/lib/utils'

const TYPE_ICONS = {
  correlation: GitMerge,
  anomaly: Zap,
  trend: TrendingUp,
  prediction: Lightbulb,
  comparison: Lightbulb,
  ranking: Lightbulb,
}

interface InsightCardProps {
  insight: Insight
}

export function InsightCard({ insight }: InsightCardProps) {
  const IconComponent = TYPE_ICONS[insight.type] ?? Lightbulb
  const severityConfig = getSeverityConfig(insight.severity)
  const confidencePct = Math.round(insight.confidence * 100)

  return (
    <article className="rounded-xl border border-surface-border bg-surface-card p-4 transition-colors hover:border-surface-border-hover">
      <div className="mb-2 flex items-start gap-3">
        <div
          className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg"
          style={{ background: `${severityConfig.color}18` }}
        >
          <IconComponent size={14} style={{ color: severityConfig.color }} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-primary">{insight.title}</p>
          <p className="mt-0.5 text-2xs text-tertiary">{formatRelative(insight.generatedAt)}</p>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-secondary">{insight.description}</p>

      {/* Confidence bar */}
      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-2xs text-tertiary">Confiança</span>
          <span className="text-2xs font-medium tabular-nums text-secondary">{confidencePct}%</span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-surface-panel">
          <div
            className="h-full rounded-full transition-all"
            style={{ width: `${confidencePct}%`, background: severityConfig.color }}
          />
        </div>
      </div>
    </article>
  )
}

export function InsightsList({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-tertiary">
        Nenhum insight gerado ainda.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {insights.map((insight) => (
        <InsightCard key={insight.id} insight={insight} />
      ))}
    </div>
  )
}
