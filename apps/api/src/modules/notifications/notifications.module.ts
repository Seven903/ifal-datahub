import {
  Controller, Post, Delete, Get, Body, Query,
  UseGuards, Module,
} from '@nestjs/common'
import { IsString, IsObject, IsOptional } from 'class-validator'
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger'
import {
  NotificationsService,
  PushSubscriptionDto,
} from './notifications.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { Roles } from '../../common/decorators/roles.decorator'
import { RolesGuard } from '../../common/guards/roles.guard'
import { CacheService } from '../../common/cache.service'

// ─── DTOs ─────────────────────────────────────────────────

class SubscribeDto implements PushSubscriptionDto {
  @IsString() endpoint!: string
  @IsObject() keys!: { p256dh: string; auth: string }
  @IsString() @IsOptional() userId?: string
  @IsString() @IsOptional() userAgent?: string
}

class TestPushDto {
  @IsString() title!: string
  @IsString() body!: string
}

// ─── Controller ───────────────────────────────────────────

@ApiTags('Notificações Push')
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get('vapid-key')
  @ApiOperation({ summary: 'Retornar VAPID public key para o frontend registrar service worker' })
  getVapidKey() {
    return { publicKey: this.service.getVapidPublicKey() }
  }

  @Post('subscribe')
  @ApiOperation({ summary: 'Registrar subscription push do browser' })
  subscribe(@Body() dto: SubscribeDto) {
    return this.service.subscribe(dto)
  }

  @Delete('subscribe')
  @ApiOperation({ summary: 'Cancelar subscription push' })
  unsubscribe(@Query('endpoint') endpoint: string) {
    return this.service.unsubscribe(endpoint)
  }

  @Post('test')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enviar push de teste para todos os subscribers (admin)' })
  async testPush(@Body() dto: TestPushDto) {
    return this.service.sendToAll({
      title: dto.title,
      body: dto.body,
      icon: '/icons/alert-icon.png',
    })
  }

  @Get('stats')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'analyst')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Estatísticas de subscriptions ativas' })
  async stats() {
    const subs = await this.service.getSubscriptions()
    return { total: subs.length, hasVapidKey: !!this.service.getVapidPublicKey() }
  }
}

// ─── Module ───────────────────────────────────────────────

@Module({
  imports: [],
  providers: [NotificationsService, CacheService],
  controllers: [NotificationsController],
  exports: [NotificationsService],
})
export class NotificationsModule {}
