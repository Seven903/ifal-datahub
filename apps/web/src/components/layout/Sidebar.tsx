'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Cloud, Wind, Car, Bus, Map,
  BarChart3, Lightbulb, Bell, Plug, Users,
  ChevronLeft, ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/stores/app.store'
import { MOCK_ALERTS } from '@/lib/mock/data'

interface NavItem {
  href: string
  label: string
  icon: React.ComponentType<{ size?: number; className?: string }>
  badge?: number | string
  badgeVariant?: 'danger' | 'info'
}

const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Painel',
    items: [
      { href: '/dashboard', label: 'Visão Geral', icon: LayoutDashboard },
      { href: '/clima', label: 'Clima', icon: Cloud },
      { href: '/qualidade-ar', label: 'Qualidade do Ar', icon: Wind },
      {
        href: '/transito',
        label: 'Trânsito',
        icon: Car,
        badge: 4,
        badgeVariant: 'danger',
      },
      { href: '/transporte', label: 'Transporte', icon: Bus },
      { href: '/mapa', label: 'Mapa Urbano', icon: Map },
    ],
  },
  {
    label: 'Análise',
    items: [
      { href: '/relatorios', label: 'Relatórios', icon: BarChart3 },
      {
        href: '/insights',
        label: 'Insights IA',
        icon: Lightbulb,
        badge: 3,
        badgeVariant: 'info',
      },
      {
        href: '/alertas',
        label: 'Alertas',
        icon: Bell,
        badge: MOCK_ALERTS.filter((a) => a.isActive).length,
        badgeVariant: 'danger',
      },
    ],
  },
  {
    label: 'Config.',
    items: [
      { href: '/fontes', label: 'Fontes de Dados', icon: Plug },
      { href: '/usuarios', label: 'Usuários', icon: Users },
    ],
  },
]

export function Sidebar() {
  const pathname = usePathname()
  const { sidebarCollapsed, toggleSidebar } = useAppStore()

  return (
    <aside
      className={cn(
        'relative flex h-full flex-col border-r border-surface-border bg-surface-elevated transition-all duration-200',
        sidebarCollapsed ? 'w-14' : 'w-[220px]',
      )}
    >
      {/* Logo */}
      <div className={cn('flex h-12 items-center border-b border-surface-border px-3', sidebarCollapsed ? 'justify-center' : 'gap-2.5')}>
        <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-brand font-bold text-xs text-black">
          IH
        </div>
        {!sidebarCollapsed && (
          <span className="text-sm font-semibold tracking-wide">
            IFAL <span className="text-brand">DataHub</span>
          </span>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label} className="mb-2">
            {!sidebarCollapsed && (
              <p className="mb-1 px-4 text-2xs font-semibold uppercase tracking-widest text-tertiary">
                {section.label}
              </p>
            )}
            {section.items.map((item) => {
              const isActive =
                item.href === '/dashboard'
                  ? pathname === '/dashboard'
                  : pathname.startsWith(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'group flex items-center gap-2.5 border-l-2 px-3 py-2 text-sm transition-all duration-100',
                    isActive
                      ? 'border-brand bg-brand-dim text-brand'
                      : 'border-transparent text-secondary hover:bg-surface-panel hover:text-primary',
                    sidebarCollapsed && 'justify-center px-0',
                  )}
                  title={sidebarCollapsed ? item.label : undefined}
                >
                  <item.icon
                    size={16}
                    className={cn('flex-shrink-0', isActive ? 'text-brand' : 'text-tertiary group-hover:text-secondary')}
                  />
                  {!sidebarCollapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className={cn(
                            'rounded-full px-1.5 py-px text-2xs font-semibold',
                            item.badgeVariant === 'danger' ? 'bg-danger/15 text-danger' : 'bg-info/15 text-info',
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      {!sidebarCollapsed && (
        <div className="border-t border-surface-border px-4 py-3">
          <p className="text-2xs text-tertiary">v1.0.0-beta</p>
          <p className="text-2xs text-tertiary">IFAL · CC BY 4.0</p>
        </div>
      )}

      {/* Collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-16 flex h-6 w-6 items-center justify-center rounded-full border border-surface-border bg-surface-card text-tertiary transition-colors hover:text-primary"
        aria-label={sidebarCollapsed ? 'Expandir sidebar' : 'Colapsar sidebar'}
      >
        {sidebarCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  )
}
