'use client'

import { Bell, BellOff, Loader2 } from 'lucide-react'
import { usePushNotifications } from '@/hooks/usePushNotifications'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface PushToggleProps {
  compact?: boolean
  className?: string
}

export function PushToggle({ compact = false, className }: PushToggleProps) {
  const { supported, permission, subscribed, loading, error, subscribe, unsubscribe } =
    usePushNotifications()

  if (!supported) return null

  async function handleToggle() {
    if (subscribed) {
      const ok = await unsubscribe()
      if (ok) toast.info('Notificações push desativadas')
    } else {
      const ok = await subscribe()
      if (ok) {
        toast.success('Notificações push ativadas', {
          description: 'Você receberá alertas críticos mesmo com o app fechado.',
        })
      } else if (error) {
        toast.error('Falha ao ativar notificações', { description: error })
      }
    }
  }

  const blocked = permission === 'denied'

  return (
    <button
      onClick={handleToggle}
      disabled={loading || blocked}
      title={
        blocked
          ? 'Notificações bloqueadas no navegador — verifique as configurações do site'
          : subscribed
          ? 'Desativar notificações push'
          : 'Ativar notificações push para alertas críticos'
      }
      className={cn(
        'flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all',
        subscribed
          ? 'border-brand/30 bg-brand-dim text-brand hover:bg-brand/20'
          : 'border-surface-border bg-surface-panel text-secondary hover:text-primary',
        blocked && 'cursor-not-allowed opacity-40',
        loading && 'cursor-wait',
        className,
      )}
    >
      {loading ? (
        <Loader2 size={13} className="animate-spin" />
      ) : subscribed ? (
        <Bell size={13} />
      ) : (
        <BellOff size={13} />
      )}
      {!compact && (
        <span>
          {loading ? 'Aguarde...' : subscribed ? 'Push ativo' : 'Ativar push'}
        </span>
      )}
    </button>
  )
}
