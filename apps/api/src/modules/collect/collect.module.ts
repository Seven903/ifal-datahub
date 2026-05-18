import { Module } from '@nestjs/common'
import { BullModule } from '@nestjs/bullmq'
import { CollectScheduler, CollectWorker, COLLECT_QUEUE } from './collect.scheduler'
import { WeatherModule } from '../weather/weather.module'
import { AirQualityModule } from '../air-quality/air-quality.module'
import { AlertsModule } from '../alerts/alerts.module'
import { InsightsModule } from '../insights/insights.module'

@Module({
  imports: [
    BullModule.registerQueue({ name: COLLECT_QUEUE }),
    WeatherModule,
    AirQualityModule,
    AlertsModule,
    InsightsModule,
  ],
  providers: [CollectScheduler, CollectWorker],
})
export class CollectModule {}
