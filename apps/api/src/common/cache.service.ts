import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import Redis from 'ioredis'

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly client: Redis
  private readonly logger = new Logger(CacheService.name)
  private readonly prefix = 'ifal:'

  constructor(private readonly config: ConfigService) {
    const url = this.config.get<string>('REDIS_URL', 'redis://localhost:6379')
    this.client = new Redis(url, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: false,
    })

    this.client.on('connect', () => this.logger.log('Redis connected'))
    this.client.on('error', (err) => this.logger.error('Redis error', err.message))
  }

  async onModuleDestroy() {
    await this.client.quit()
  }

  private key(k: string): string {
    return `${this.prefix}${k}`
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.client.get(this.key(key))
      if (!raw) return null
      return JSON.parse(raw) as T
    } catch (err) {
      this.logger.warn(`Cache GET failed for "${key}": ${(err as Error).message}`)
      return null
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    try {
      await this.client.setex(this.key(key), ttlSeconds, JSON.stringify(value))
    } catch (err) {
      this.logger.warn(`Cache SET failed for "${key}": ${(err as Error).message}`)
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.client.del(this.key(key))
    } catch (err) {
      this.logger.warn(`Cache DEL failed for "${key}": ${(err as Error).message}`)
    }
  }

  async delPattern(pattern: string): Promise<void> {
    try {
      const keys = await this.client.keys(this.key(pattern))
      if (keys.length > 0) {
        await this.client.del(...keys)
      }
    } catch (err) {
      this.logger.warn(`Cache DEL pattern failed for "${pattern}": ${(err as Error).message}`)
    }
  }

  /**
   * Cache-aside pattern: try cache, on miss call loader and cache result.
   */
  async getOrSet<T>(key: string, loader: () => Promise<T>, ttlSeconds: number): Promise<T> {
    const cached = await this.get<T>(key)
    if (cached !== null) return cached

    const fresh = await loader()
    await this.set(key, fresh, ttlSeconds)
    return fresh
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.client.ping()
      return true
    } catch {
      return false
    }
  }
}
