import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { CacheService } from '../../common/cache.service'

@Injectable()
export class DataSourcesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async findAll() {
    return this.cache.getOrSet(
      'data-sources:all',
      () => this.prisma.dataSource.findMany({ orderBy: { name: 'asc' } }),
      30, // 30s — fast refresh for status monitoring
    )
  }

  async findById(id: string) {
    return this.prisma.dataSource.findUnique({ where: { id } })
  }

  async getSystemHealth() {
    const sources = await this.prisma.dataSource.findMany()
    const online = sources.filter((s: { status: string }) => s.status === 'online').length
    const degraded = sources.filter((s: { status: string }) => s.status === 'degraded').length
    const offline = sources.filter((s: { status: string }) => s.status === 'offline').length

    return {
      total: sources.length,
      online,
      degraded,
      offline,
      healthPct: Math.round((online / sources.length) * 100),
      sources,
    }
  }
}
