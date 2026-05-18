import {
  Controller, Get, Query, Res, UseGuards, Module,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiQuery, ApiBearerAuth } from '@nestjs/swagger'
import { FastifyReply } from 'fastify'
import {
  ExportService,
  ExportFormat,
  ExportPeriod,
  ExportTemplate,
} from './export.service'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import type { JwtPayload } from '../../common/guards/jwt-auth.guard'

const MIME: Record<ExportFormat, string> = {
  pdf:  'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv:  'text/csv; charset=utf-8',
}

const EXT: Record<ExportFormat, string> = {
  pdf: 'pdf', xlsx: 'xlsx', csv: 'csv',
}

@ApiTags('Exportação')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('export')
export class ExportController {
  constructor(private readonly service: ExportService) {}

  @Get()
  @ApiOperation({ summary: 'Exportar relatório em PDF, XLSX ou CSV' })
  @ApiQuery({ name: 'template', enum: ['daily-summary','weekly-climate','traffic-incidents','air-quality-monthly','alerts-log','full-export'] })
  @ApiQuery({ name: 'format',   enum: ['pdf','xlsx','csv'], required: false })
  @ApiQuery({ name: 'period',   enum: ['24h','7d','30d','90d'], required: false })
  async export(
    @Query('template') template: ExportTemplate = 'alerts-log',
    @Query('format')   format: ExportFormat    = 'xlsx',
    @Query('period')   period: ExportPeriod    = '7d',
    @CurrentUser()     user: JwtPayload,
    @Res()             reply: FastifyReply,
  ) {
    const req = { template, format, period, requestedBy: user.email }
    let buffer: Buffer

    switch (format) {
      case 'pdf':  buffer = await this.service.exportPdf(req);   break
      case 'xlsx': buffer = await this.service.exportExcel(req); break
      case 'csv':  buffer = await this.service.exportCsv(req);   break
      default:     buffer = await this.service.exportExcel(req)
    }

    const filename = `ifal-datahub_${template}_${period}_${Date.now()}.${EXT[format]}`

    await reply
      .header('Content-Type', MIME[format])
      .header('Content-Disposition', `attachment; filename="${filename}"`)
      .header('Content-Length', buffer.length)
      .send(buffer)
  }
}

@Module({
  providers: [ExportService],
  controllers: [ExportController],
  exports: [ExportService],
})
export class ExportModule {}
