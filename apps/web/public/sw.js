// IFAL DataHub — Service Worker
// Gerencia notificações push em background

const CACHE_NAME = 'ifal-datahub-v1'

// ── Install ──────────────────────────────────────────────────
self.addEventListener('install', (event) => {
  console.log('[SW] Install')
  self.skipWaiting()
})

// ── Activate ─────────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  console.log('[SW] Activate')
  event.waitUntil(self.clients.claim())
})

// ── Push event ────────────────────────────────────────────────
self.addEventListener('push', (event) => {
  if (!event.data) return

  let payload
  try {
    payload = event.data.json()
  } catch {
    payload = { title: 'IFAL DataHub', body: event.data.text() }
  }

  const options = {
    body:    payload.body ?? '',
    icon:    payload.icon  ?? '/icons/icon-192.png',
    badge:   payload.badge ?? '/icons/badge-72.png',
    tag:     payload.tag   ?? 'ifal-datahub',
    data:    payload.data  ?? {},
    vibrate: [200, 100, 200],
    actions: [
      { action: 'view',    title: 'Ver detalhes' },
      { action: 'dismiss', title: 'Dispensar'    },
    ],
    requireInteraction: payload.data?.severity === 'critical',
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, options)
  )
})

// ── Notification click ────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'dismiss') return

  const url = event.notification.data?.url ?? '/'

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.focus()
          client.navigate(url)
          return
        }
      }
      return self.clients.openWindow(url)
    })
  )
})
