'use client'

import { useState, useEffect } from 'react'
import { RefreshCw, Bell, Settings, Download, Search } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/stores/app.store'
import { MOCK_ALERTS } from '@/lib/mock/data'
import { toast } from 'sonner'
import { PushToggle } from '@/components/notifications/PushToggle'

export function Topbar() {
  const { isRefreshing, setRefreshing, setLastRefreshed, lastRefreshedAt } = useAppStore()
  const [currentTime, setCurrentTime] = useState(new Date())
  const activeAlerts = MOCK_ALERTS.filter((a) => a.isActive).length

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 60_000)
    return () => clearInterval(interval)
  }, [])

  async function handleRefresh() {
    setRefreshing(true)
    // Simulate API call
    await new Promise((r) => setTimeout(r, 1200))
    setRefreshing(false)
    setLastRefreshed()
    toast.success('Dados atualizados', {
      description: 'Todas as fontes foram consultadas com sucesso.',
    })
  }

  return (
    <header className="flex h-12 flex-shrink-0 items-center justify-between border-b border-surface-border bg-surface-elevated px-5">
      {/* Live status */}
      <div className="flex items-center gap-2">
        <span className="live-indicator text-2xs font-medium">
          Ao vivo
        </span>
        <span className="hidden text-2xs text-tertiary sm:block">
          {lastRefreshedAt
            ? `Atualizado às ${format(lastRefreshedAt, 'HH:mm')}`
            : 'Nunca atualizado'}
        </span>
        <span className="text-2xs text-tertiary">·</span>
        <span className="text-2xs text-tertiary">
          {format(currentTime, "EEEE, dd 'de' MMM · HH:mm", { locale: ptBR })}
        </span>
        <span className="text-2xs text-tertiary">·</span>
        <span className="text-2xs text-tertiary">Maceió, AL</span>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5">
        {/* Search (placeholder) */}
        <button
          className="flex h-7 w-7 items-center justify-center rounded-md border border-surface-border bg-surface-panel text-tertiary transition-colors hover:text-primary"
          aria-label="Buscar"
        >
          <Search size={13} />
        </button>

        {/* Export */}
        <button
          className="flex h-7 items-center gap-1.5 rounded-md border border-surface-border bg-surface-panel px-2.5 text-xs text-secondary transition-colors hover:text-primary"
          aria-label="Exportar dados"
        >
          <Download size={12} />
          <span className="hidden sm:inline">Exportar</span>
        </button>

        {/* Alerts */}
        <button
          className="relative flex h-7 w-7 items-center justify-center rounded-md border border-surface-border bg-surface-panel text-tertiary transition-colors hover:text-primary"
          aria-label={`${activeAlerts} alertas ativos`}
        >
          <Bell size={13} />
          {activeAlerts > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-2xs font-bold text-white">
              {activeAlerts}
            </span>
          )}
        </button>

        {/* Settings */}
        <button
          className="flex h-7 w-7 items-center justify-center rounded-md border border-surface-border bg-surface-panel text-tertiary transition-colors hover:text-primary"
          aria-label="Configurações"
        >
          <Settings size={13} />
        </button>

        {/* Push notifications */}
        <PushToggle compact />

        {/* Refresh */}
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex h-7 items-center gap-1.5 rounded-md bg-brand px-2.5 text-xs font-semibold text-black transition-all hover:bg-brand-300 disabled:opacity-60"
        >
          <RefreshCw size={12} className={cn(isRefreshing && 'animate-spin')} />
          <span className="hidden sm:inline">{isRefreshing ? 'Atualizando...' : 'Atualizar'}</span>
        </button>

        {/* Avatar */}
        <div className="ml-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-brand text-2xs font-semibold text-white">
          MS
        </div>
      </div>
    </header>
  )
}
