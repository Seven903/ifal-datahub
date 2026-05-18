import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { ThrottlerModule } from '@nestjs/throttler'
import { ScheduleModule } from '@nestjs/schedule'
import { BullModule } from '@nestjs/bullmq'
import { EventEmitterModule } from '@nestjs/event-emitter'
import { validateConfig } from './config/env.config'
import { PrismaModule } from './prisma/prisma.module'
import { CacheService } from './common/cache.service'
import { AuthModule } from './modules/auth/auth.module'
import { WeatherModule } from './modules/weather/weather.module'
import { AirQualityModule } from './modules/air-quality/air-quality.module'
import { TrafficModule } from './modules/traffic/traffic.module'
import { TransportModule } from './modules/transport/transport.module'
import { AlertsModule } from './modules/alerts/alerts.module'
import { InsightsModule } from './modules/insights/insights.module'
import { UsersModule } from './modules/users/users.module'
import { DataSourcesModule } from './modules/data-sources/data-sources.module'
import { CollectModule } from './modules/collect/collect.module'
import { ExportModule } from './modules/export/export.module'
import { NotificationsModule } from './modules/notifications/notifications.module'
import { MetricsModule } from './modules/metrics/metrics.module'
import { HealthController } from './health.controller'

@Module({
  imports: [
    // ── Config (global) ─────────────────────────────────
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateConfig,
      envFilePath: ['.env.local', '.env'],
    }),

    // ── Event Emitter (pub/sub interno) ─────────────────
    EventEmitterModule.forRoot({ wildcard: false, maxListeners: 20 }),

    // ── Rate Limiting ───────────────────────────────────
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [{
          ttl: config.get<number>('THROTTLE_TTL_SEC', 60) * 1_000,
          limit: config.get<number>('THROTTLE_LIMIT', 120),
        }],
      }),
    }),

    // ── Cron Scheduler ──────────────────────────────────
    ScheduleModule.forRoot(),

    // ── BullMQ ──────────────────────────────────────────
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redisUrl = config.get<string>('REDIS_URL', 'redis://localhost:6379')
        const parsed = new URL(redisUrl)
        return {
          connection: {
            host: parsed.hostname,
            port: parseInt(parsed.port || '6379', 10),
            password: parsed.password || undefined,
            db: parsed.pathname ? parseInt(parsed.pathname.slice(1) || '0', 10) : 0,
          },
          defaultJobOptions: {
            attempts: 3,
            backoff: { type: 'exponential', delay: 2_000 },
            removeOnComplete: { count: 20 },
            removeOnFail: { count: 10 },
          },
        }
      },
    }),

    // ── Infrastructure ───────────────────────────────────
    PrismaModule,

    // ── Domain modules ───────────────────────────────────
    AuthModule,
    WeatherModule,
    AirQualityModule,
    TrafficModule,
    TransportModule,
    AlertsModule,
    InsightsModule,
    UsersModule,
    DataSourcesModule,
    CollectModule,

    // ── Phase 3 modules ──────────────────────────────────
    ExportModule,
    NotificationsModule,
    MetricsModule,
  ],
  providers: [CacheService],
  controllers: [HealthController],
})
export class AppModule {}
