'use client'

import { useState, useEffect, useCallback } from 'react'

interface PushState {
  supported: boolean
  permission: NotificationPermission | 'loading'
  subscribed: boolean
  loading: boolean
  error: string | null
}

const API_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000'

function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const output = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) {
    output[i] = raw.charCodeAt(i)
  }
  return output.buffer as ArrayBuffer
}

async function getVapidPublicKey(): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/api/notifications/vapid-key`)
    if (!res.ok) return null
    const data = await res.json() as { data: { publicKey: string } }
    return data.data.publicKey || null
  } catch {
    return null
  }
}

async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  try {
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    await navigator.serviceWorker.ready
    return reg
  } catch (err) {
    console.error('[Push] SW registration failed:', err)
    return null
  }
}

export function usePushNotifications() {
  const [state, setState] = useState<PushState>({
    supported: false,
    permission: 'loading',
    subscribed: false,
    loading: false,
    error: null,
  })

  useEffect(() => {
    const supported =
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window

    setState((s) => ({
      ...s,
      supported,
      permission: supported ? Notification.permission : 'denied',
    }))

    if (!supported) return

    // Check if already subscribed
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        setState((s) => ({ ...s, subscribed: !!sub }))
      })
      .catch(() => null)
  }, [])

  const subscribe = useCallback(async (): Promise<boolean> => {
    setState((s) => ({ ...s, loading: true, error: null }))

    try {
      // 1. Request permission
      const permission = await Notification.requestPermission()
      setState((s) => ({ ...s, permission }))
      if (permission !== 'granted') {
        setState((s) => ({ ...s, loading: false, error: 'Permissão negada pelo usuário' }))
        return false
      }

      // 2. Register SW
      const reg = await registerServiceWorker()
      if (!reg) throw new Error('Service Worker não pôde ser registrado')

      // 3. Get VAPID key from API
      const vapidKey = await getVapidPublicKey()
      if (!vapidKey) throw new Error('VAPID key não configurada no servidor')

      // 4. Subscribe to push manager
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      })

      // 5. Send subscription to API
      const sub = subscription.toJSON() as {
        endpoint: string
        keys: { p256dh: string; auth: string }
      }

      const res = await fetch(`${API_URL}/api/notifications/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          keys: sub.keys,
          userAgent: navigator.userAgent,
        }),
      })

      if (!res.ok) throw new Error('Falha ao registrar subscription no servidor')

      setState((s) => ({ ...s, subscribed: true, loading: false }))
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      setState((s) => ({ ...s, loading: false, error: message }))
      return false
    }
  }, [])

  const unsubscribe = useCallback(async (): Promise<boolean> => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await fetch(
          `${API_URL}/api/notifications/subscribe?endpoint=${encodeURIComponent(sub.endpoint)}`,
          { method: 'DELETE' },
        )
        await sub.unsubscribe()
      }
      setState((s) => ({ ...s, subscribed: false, loading: false }))
      return true
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao cancelar inscrição'
      setState((s) => ({ ...s, loading: false, error: message }))
      return false
    }
  }, [])

  return { ...state, subscribe, unsubscribe }
}
