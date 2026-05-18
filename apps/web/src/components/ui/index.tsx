import { type HTMLAttributes, type ReactNode, forwardRef } from 'react'
import { cn } from '@/lib/utils'
import type { Severity } from '@/types'

// ─── Card ──────────────────────────────────────────────────

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export const Card = forwardRef<HTMLDivElement, CardProps>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('rounded-xl border border-surface-border bg-surface-card', className)}
    {...props}
  >
    {children}
  </div>
))
Card.displayName = 'Card'

interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  title: string
  subtitle?: string
  action?: ReactNode
  badge?: ReactNode
}

export function CardHeader({ title, subtitle, action, badge, className }: CardHeaderProps) {
  return (
    <div className={cn('flex items-start justify-between border-b border-surface-border px-4 py-3', className)}>
      <div>
        <h3 className="text-sm font-semibold text-primary">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-secondary">{subtitle}</p>}
      </div>
      <div className="flex items-center gap-2">
        {badge}
        {action}
      </div>
    </div>
  )
}

// ─── Badge ─────────────────────────────────────────────────

type BadgeVariant = 'default' | 'brand' | 'danger' | 'warning' | 'info' | 'success'

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
  dot?: boolean
}

const BADGE_VARIANTS: Record<BadgeVariant, string> = {
  default: 'bg-surface-panel text-secondary',
  brand: 'bg-brand-dim text-brand',
  danger: 'bg-danger/12 text-danger',
  warning: 'bg-warning/12 text-warning',
  info: 'bg-info/12 text-info',
  success: 'bg-brand-dim text-brand',
}

export function Badge({ children, variant = 'default', className, dot }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-semibold',
        BADGE_VARIANTS[variant],
        className,
      )}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: 'currentColor' }}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}

// ─── Severity Badge ────────────────────────────────────────

const SEVERITY_BADGE_MAP: Record<Severity, BadgeVariant> = {
  critical: 'danger',
  high: 'danger',
  medium: 'warning',
  low: 'info',
  info: 'default',
}

const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Crítico',
  high: 'Alto',
  medium: 'Médio',
  low: 'Baixo',
  info: 'Info',
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <Badge variant={SEVERITY_BADGE_MAP[severity]} dot>
      {SEVERITY_LABELS[severity]}
    </Badge>
  )
}

// ─── KPI Card ──────────────────────────────────────────────

interface KpiCardProps {
  label: string
  value: string | number
  delta?: { value: string; direction: 'up' | 'down' | 'neutral'; label: string }
  icon: ReactNode
  iconBg?: string
  valueColor?: string
  className?: string
}

export function KpiCard({ label, value, delta, icon, iconBg, valueColor, className }: KpiCardProps) {
  return (
    <Card className={cn('p-4 transition-colors hover:border-surface-border-hover', className)}>
      <div className="mb-2.5 flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-secondary">{label}</p>
        <div
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-lg',
            iconBg ?? 'bg-surface-panel',
          )}
        >
          {icon}
        </div>
      </div>
      <p className={cn('text-3xl font-semibold tabular-nums leading-none', valueColor ?? 'text-primary')}>
        {value}
      </p>
      {delta && (
        <p className="mt-1.5 flex items-center gap-1 text-xs">
          <span
            className={cn(
              delta.direction === 'up' && delta.label.includes('melhor') ? 'text-brand' : '',
              delta.direction === 'up' && !delta.label.includes('melhor') ? 'text-danger' : '',
              delta.direction === 'down' ? 'text-brand' : '',
              delta.direction === 'neutral' ? 'text-secondary' : '',
            )}
          >
            {delta.value}
          </span>
          <span className="text-tertiary">{delta.label}</span>
        </p>
      )}
    </Card>
  )
}

// ─── Stat Row ──────────────────────────────────────────────

export function StatRow({ label, value, unit, className }: { label: string; value: string | number; unit?: string; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between', className)}>
      <span className="text-xs text-secondary">{label}</span>
      <span className="text-xs font-medium tabular-nums text-primary">
        {value}
        {unit && <span className="ml-0.5 text-tertiary">{unit}</span>}
      </span>
    </div>
  )
}

// ─── Section Header ────────────────────────────────────────

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between">
      <div>
        <h2 className="text-xl font-semibold text-primary">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-secondary">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  )
}

// ─── Empty State ───────────────────────────────────────────

export function EmptyState({ title, description, icon }: { title: string; description?: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      {icon && <div className="mb-2 text-tertiary">{icon}</div>}
      <p className="text-sm font-medium text-secondary">{title}</p>
      {description && <p className="text-xs text-tertiary">{description}</p>}
    </div>
  )
}

// ─── Loading Skeleton ──────────────────────────────────────

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded bg-surface-panel', className)}
      aria-hidden="true"
    />
  )
}
