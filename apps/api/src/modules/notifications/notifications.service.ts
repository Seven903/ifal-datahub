import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter'
import * as webpush from 'web-push'
import { CacheService } from '../../common/cache.service'
import type { MetricsService } from '../metrics/metrics.service'

// ─── Types ────────────────────────────────────────────────

export interface PushSubscriptionDto {
  endpoint: string
  keys: { p256dh: string; auth: string }
  userId?: string
  userAgent?: string
}

export interface AlertCreatedEvent {
  id: string
  title: string
  description: string
  severity: string
  category: string
  affectedArea?: string
}

// ─── VAPID keys cache key ─────────────────────────────────
const SUBS_CACHE_KEY = 'push:subscriptions'
const SUB_TTL = 30 * 24 * 3600 // 30 days

// ─── Service ─────────────────────────────────────────────

@Injectable()
export class NotificationsService implements OnModuleInit {
  private readonly logger = new Logger(NotificationsService.name)
  private vapidConfigured = false

  constructor(
    private readonly config: ConfigService,
    private readonly cache: CacheService,
  ) {}

  onModuleInit() {
    const publicKey  = this.config.get<string>('VAPID_PUBLIC_KEY')
    const privateKey = this.config.get<string>('VAPID_PRIVATE_KEY')
    const contact   = this.config.get<string>('VAPID_CONTACT', 'mailto:admin@ifal.edu.br')

    if (!publicKey || !privateKey) {
      this.logger.warn(
        'VAPID keys não configuradas. Push notifications desativadas.\n' +
        'Execute: node -e "const wp=require(\'web-push\');console.log(JSON.stringify(wp.generateVAPIDKeys()))" ' +
        'para gerar e adicione ao .env',
      )
      return
    }

    webpush.setVapidDetails(contact, publicKey, privateKey)
    this.vapidConfigured = true
    this.logger.log('Web Push configurado com VAPID keys')
  }

  // ── Subscription management ──────────────────────────────

  async subscribe(dto: PushSubscriptionDto): Promise<{ success: boolean; message: string }> {
    const subs = await this.getSubscriptions()
    const exists = subs.some((s) => s.endpoint === dto.endpoint)

    if (!exists) {
      subs.push(dto)
      await this.cache.set(SUBS_CACHE_KEY, subs, SUB_TTL)
      this.logger.log(`New push subscription: ${dto.endpoint.slice(0, 40)}…`)
    }

    return { success: true, message: exists ? 'Já inscrito' : 'Inscrito com sucesso' }
  }

  async unsubscribe(endpoint: string): Promise<{ success: boolean }> {
    const subs = await this.getSubscriptions()
    const filtered = subs.filter((s) => s.endpoint !== endpoint)
    await this.cache.set(SUBS_CACHE_KEY, filtered, SUB_TTL)
    return { success: true }
  }

  async getSubscriptions(): Promise<PushSubscriptionDto[]> {
    return (await this.cache.get<PushSubscriptionDto[]>(SUBS_CACHE_KEY)) ?? []
  }

  // ── Send notifications ───────────────────────────────────

  @OnEvent('alert.created')
  async onAlertCreated(event: AlertCreatedEvent) {
    // Only push for critical and high severity alerts
    if (!['critical', 'high'].includes(event.severity)) return
    await this.sendToAll({
      title: `⚠ Alerta ${event.severity === 'critical' ? 'Crítico' : 'Alto'}: ${event.category}`,
      body: event.title,
      icon: '/icons/alert-icon.png',
      badge: '/icons/badge.png',
      tag: `alert-${event.id}`,
      data: { alertId: event.id, url: `/alertas` },
    })
  }

  async sendToAll(payload: {
    title: string
    body: string
    icon?: string
    badge?: string
    tag?: string
    data?: Record<string, unknown>
  }): Promise<{ sent: number; failed: number }> {
    if (!this.vapidConfigured) {
      this.logger.warn('Push notifications não configuradas, ignorando envio')
      return { sent: 0, failed: 0 }
    }

    const subs = await this.getSubscriptions()
    if (subs.length === 0) return { sent: 0, failed: 0 }

    const payloadStr = JSON.stringify(payload)
    let sent = 0, failed = 0
    const toRemove: string[] = []

    await Promise.all(subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payloadStr,
          { TTL: 3600, urgency: 'high' },
        )
        sent++
      } catch (err: unknown) {
        const status = (err as { statusCode?: number }).statusCode
        if (status === 410 || status === 404) {
          // Subscription expired — mark for removal
          toRemove.push(sub.endpoint)
        }
        failed++
        this.logger.warn(`Push send failed [${status}]: ${sub.endpoint.slice(0, 40)}…`)
      }
    }))

    // Clean expired subscriptions
    if (toRemove.length > 0) {
      const cleaned = subs.filter((s) => !toRemove.includes(s.endpoint))
      await this.cache.set(SUBS_CACHE_KEY, cleaned, SUB_TTL)
    }

    this.logger.log(`Push: sent=${sent} failed=${failed} total=${subs.length}`)
    return { sent, failed }
  }

  getVapidPublicKey(): string {
    return this.config.get<string>('VAPID_PUBLIC_KEY', '')
  }
}
