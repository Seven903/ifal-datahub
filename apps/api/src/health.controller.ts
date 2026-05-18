import { Controller, Get } from '@nestjs/common'
import { ApiTags, ApiOperation } from '@nestjs/swagger'
import { PrismaService } from './prisma/prisma.service'
import { CacheService } from './common/cache.service'

@ApiTags('Sistema')
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Health check do sistema' })
  async check() {
    const [db, redis] = await Promise.all([
      this.prisma.healthCheck(),
      this.cache.healthCheck(),
    ])

    const status = db && redis ? 'ok' : 'degraded'

    return {
      status,
      version: process.env['npm_package_version'] ?? '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      services: {
        database: db ? 'ok' : 'error',
        cache: redis ? 'ok' : 'error',
      },
    }
  }
}
