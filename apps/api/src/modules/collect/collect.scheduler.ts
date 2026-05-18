import { Processor, WorkerHost, InjectQueue } from '@nestjs/bullmq'
import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { Queue, Job } from 'bullmq'
import { WeatherService } from '../weather/weather.service'
import { AirQualityService } from '../air-quality/air-quality.service'
import { AlertsService } from '../alerts/alerts.service'
import { InsightsService } from '../insights/insights.service'

export const COLLECT_QUEUE = 'collect'

export type CollectJobName =
  | 'weather'
  | 'air-quality'
  | 'alerts-sync'
  | 'alerts-expire'
  | 'insights-generate'

// ─── Scheduler (enqueues jobs via Cron) ───────────────────

@Injectable()
export class CollectScheduler implements OnModuleInit {
  private readonly logger = new Logger(CollectScheduler.name)

  constructor(
    @InjectQueue(COLLECT_QUEUE) private readonly queue: Queue<null, unknown, CollectJobName>,
  ) {}

  async onModuleInit() {
    // Warm up on startup
    await this.enqueueAll()
    this.logger.log('Initial collect jobs enqueued')
  }

  @Cron('*/15 * * * *') // every 15 min
  async scheduleWeather() {
    await this.queue.add('weather', null, { removeOnComplete: 10, removeOnFail: 5 })
  }

  @Cron('0 * * * *') // every hour
  async scheduleAirQuality() {
    await this.queue.add('air-quality', null, { removeOnComplete: 10, removeOnFail: 5 })
  }

  @Cron('*/30 * * * *') // every 30 min
  async scheduleAlertsSync() {
    await this.queue.add('alerts-sync', null, { removeOnComplete: 10, removeOnFail: 5 })
  }

  @Cron(CronExpression.EVERY_HOUR)
  async scheduleAlertsExpire() {
    await this.queue.add('alerts-expire', null, { removeOnComplete: 5, removeOnFail: 3 })
  }

  @Cron('0 */6 * * *') // every 6 hours
  async scheduleInsights() {
    await this.queue.add('insights-generate', null, { removeOnComplete: 5, removeOnFail: 3 })
  }

  private async enqueueAll() {
    const jobs: CollectJobName[] = ['weather', 'air-quality', 'alerts-sync', 'insights-generate']
    for (const name of jobs) {
      await this.queue.add(name, null, { removeOnComplete: 5, removeOnFail: 3 })
    }
  }
}

// ─── Worker (processes jobs) ───────────────────────────────

@Processor(COLLECT_QUEUE, { concurrency: 2 })
export class CollectWorker extends WorkerHost {
  private readonly logger = new Logger(CollectWorker.name)

  constructor(
    private readonly weather: WeatherService,
    private readonly airQuality: AirQualityService,
    private readonly alerts: AlertsService,
    private readonly insights: InsightsService,
  ) {
    super()
  }

  override async process(job: Job<null, unknown, CollectJobName>): Promise<unknown> {
    this.logger.debug(`Processing job: ${job.name}`)
    const start = Date.now()

    try {
      let result: unknown

      switch (job.name) {
        case 'weather':
          result = await this.weather.getForecast()
          break
        case 'air-quality':
          result = await this.airQuality.getCurrent()
          break
        case 'alerts-sync':
          result = { inserted: await this.alerts.syncFromInmet() }
          break
        case 'alerts-expire':
          result = { deactivated: await this.alerts.deactivateExpired() }
          break
        case 'insights-generate':
          result = { generated: await this.insights.generate() }
          break
        default:
          this.logger.warn(`Unknown job: ${job.name}`)
          return null
      }

      this.logger.log(`Job ${job.name} completed in ${Date.now() - start}ms`)
      return result
    } catch (err) {
      this.logger.error(`Job ${job.name} failed: ${(err as Error).message}`)
      throw err // BullMQ will retry according to job config
    }
  }
}
