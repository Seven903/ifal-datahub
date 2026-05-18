import { Injectable, Logger, BadRequestException } from '@nestjs/common'
import * as ExcelJS from 'exceljs'
import { PrismaService } from '../../prisma/prisma.service'

export type ExportPeriod = '24h' | '7d' | '30d' | '90d'
export type ExportFormat = 'pdf' | 'xlsx' | 'csv'
export type ExportTemplate =
  | 'daily-summary'
  | 'weekly-climate'
  | 'traffic-incidents'
  | 'air-quality-monthly'
  | 'alerts-log'
  | 'full-export'

interface ExportRequest {
  template: ExportTemplate
  format: ExportFormat
  period: ExportPeriod
  requestedBy: string
}

// ─── Date range helper ─────────────────────────────────────

function getPeriodStart(period: ExportPeriod): Date {
  const msMap: Record<ExportPeriod, number> = {
    '24h': 24 * 3_600_000,
    '7d':  7  * 86_400_000,
    '30d': 30 * 86_400_000,
    '90d': 90 * 86_400_000,
  }
  return new Date(Date.now() - (msMap[period] ?? msMap['7d']))
}

// ─── Service ───────────────────────────────────────────────

@Injectable()
export class ExportService {
  private readonly logger = new Logger(ExportService.name)

  constructor(private readonly prisma: PrismaService) {}

  // ── PDF ─────────────────────────────────────────────────

  async exportPdf(req: ExportRequest): Promise<Buffer> {
    this.logger.log(`PDF export: ${req.template} / ${req.period}`)
    const html = await this.buildHtml(req)
    return this.renderPdf(html)
  }

  private async renderPdf(html: string): Promise<Buffer> {
    // Puppeteer is a large optional dep — import lazily to avoid startup cost
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const puppeteer = require('puppeteer') as typeof import('puppeteer')

    const browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage', // important on Windows/WSL
      ],
    })

    try {
      const page = await browser.newPage()
      await page.setContent(html, { waitUntil: 'networkidle0' })
      const pdf = await page.pdf({
        format: 'A4',
        margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' },
        printBackground: true,
      })
      return Buffer.from(pdf)
    } finally {
      await browser.close()
    }
  }

  private async buildHtml(req: ExportRequest): Promise<string> {
    const since = getPeriodStart(req.period)
    const now = new Date()

    let bodyContent = ''

    switch (req.template) {
      case 'daily-summary':
      case 'weekly-climate': {
        const snapshots = await this.prisma.weatherSnapshot.findMany({
          where: { collectedAt: { gte: since } },
          orderBy: { collectedAt: 'desc' },
          take: 100,
        })
        const alerts = await this.prisma.alert.findMany({
          where: { startedAt: { gte: since } },
          orderBy: { startedAt: 'desc' },
          take: 50,
        })

        const avgTemp = snapshots.length
          ? (snapshots.reduce((s: number, r: { temperature?: unknown }) => s + Number(r.temperature ?? 0), 0) / snapshots.length).toFixed(1)
          : 'N/D'

        bodyContent = `
          <h2>Resumo Climático</h2>
          <div class="kpi-grid">
            <div class="kpi"><div class="kpi-value">${avgTemp}°C</div><div class="kpi-label">Temperatura média</div></div>
            <div class="kpi"><div class="kpi-value">${snapshots.length}</div><div class="kpi-label">Registros coletados</div></div>
            <div class="kpi"><div class="kpi-value">${alerts.length}</div><div class="kpi-label">Alertas emitidos</div></div>
          </div>
          <h2>Alertas do Período</h2>
          <table>
            <thead><tr><th>Título</th><th>Severidade</th><th>Categoria</th><th>Fonte</th><th>Data</th></tr></thead>
            <tbody>
              ${alerts.map((a: { title: string; severity: string; category: string; sourceName: string; startedAt: Date }) => `
                <tr>
                  <td>${a.title}</td>
                  <td><span class="badge badge-${a.severity}">${a.severity}</span></td>
                  <td>${a.category}</td>
                  <td>${a.sourceName}</td>
                  <td>${new Date(a.startedAt).toLocaleString('pt-BR')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `
        break
      }

      case 'alerts-log':
      case 'full-export': {
        const alerts = await this.prisma.alert.findMany({
          where: { startedAt: { gte: since } },
          orderBy: { startedAt: 'desc' },
        })
        bodyContent = `
          <h2>Log de Alertas</h2>
          <p class="subtitle">${alerts.length} alertas no período</p>
          <table>
            <thead><tr><th>ID</th><th>Título</th><th>Severidade</th><th>Categoria</th><th>Fonte</th><th>Ativo</th><th>Início</th></tr></thead>
            <tbody>
              ${alerts.map((a: { id: string; type: string; category: string; title: string; severity: string; sourceName: string; isActive: boolean; startedAt: Date }) => `
                <tr>
                  <td class="mono">${a.id.slice(0, 8)}…</td>
                  <td>${a.title}</td>
                  <td><span class="badge badge-${a.severity}">${a.severity}</span></td>
                  <td>${a.category}</td>
                  <td>${a.sourceName}</td>
                  <td>${a.isActive ? '✓' : '✗'}</td>
                  <td>${new Date(a.startedAt).toLocaleString('pt-BR')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `
        break
      }

      default:
        bodyContent = '<p>Template não implementado.</p>'
    }

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>IFAL DataHub — Relatório</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #1a1a2e; background: #fff; }
    .header { background: #0A0A0F; color: #fff; padding: 20px 24px; display: flex; justify-content: space-between; align-items: center; }
    .header-logo { font-size: 18px; font-weight: 700; }
    .header-logo span { color: #00D4AA; }
    .header-meta { font-size: 10px; color: #8A8880; text-align: right; }
    .content { padding: 24px; }
    h1 { font-size: 20px; color: #0A0A0F; margin-bottom: 4px; }
    h2 { font-size: 14px; color: #0A0A0F; margin: 20px 0 10px; border-bottom: 1px solid #eee; padding-bottom: 4px; }
    .subtitle { font-size: 11px; color: #666; margin-bottom: 12px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 12px 0; }
    .kpi { background: #f8f9fa; border: 1px solid #e9ecef; border-radius: 8px; padding: 12px; text-align: center; }
    .kpi-value { font-size: 24px; font-weight: 700; color: #00D4AA; }
    .kpi-label { font-size: 10px; color: #666; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { background: #f1f3f5; padding: 8px 10px; text-align: left; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: #555; border-bottom: 2px solid #dee2e6; }
    td { padding: 7px 10px; border-bottom: 1px solid #f1f3f5; font-size: 11px; }
    tr:last-child td { border-bottom: none; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 10px; font-size: 10px; font-weight: 600; }
    .badge-critical { background: #ffe0e0; color: #c0392b; }
    .badge-high { background: #fde8d8; color: #e67e22; }
    .badge-medium { background: #fef9e7; color: #f39c12; }
    .badge-low { background: #e8f8f5; color: #1abc9c; }
    .badge-info { background: #eaf4fb; color: #2980b9; }
    .mono { font-family: 'Courier New', monospace; font-size: 10px; color: #888; }
    .footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #eee; font-size: 10px; color: #aaa; text-align: center; }
  </style>
</head>
<body>
  <div class="header">
    <div class="header-logo">IFAL <span>DataHub</span></div>
    <div class="header-meta">
      <div>Relatório: ${req.template}</div>
      <div>Período: ${req.period} · Gerado em ${now.toLocaleString('pt-BR')}</div>
    </div>
  </div>
  <div class="content">
    <h1>Relatório — ${req.period.toUpperCase()}</h1>
    <p class="subtitle">Solicitado por ${req.requestedBy} · ${now.toLocaleString('pt-BR')}</p>
    ${bodyContent}
  </div>
  <div class="content">
    <div class="footer">IFAL DataHub v1.0.0 · Dados públicos · CC BY 4.0 · ifal.edu.br</div>
  </div>
</body>
</html>`
  }

  // ── Excel ────────────────────────────────────────────────

  async exportExcel(req: ExportRequest): Promise<Buffer> {
    this.logger.log(`Excel export: ${req.template} / ${req.period}`)
    const since = getPeriodStart(req.period)

    const wb = new ExcelJS.Workbook()
    wb.creator = 'IFAL DataHub'
    wb.created = new Date()
    wb.properties.date1904 = false

    switch (req.template) {
      case 'alerts-log':
        await this.buildAlertsSheet(wb, since)
        break
      case 'traffic-incidents':
        await this.buildTrafficSheet(wb, since)
        break
      case 'air-quality-monthly':
        await this.buildAirQualitySheet(wb, since)
        break
      case 'full-export':
        await this.buildAlertsSheet(wb, since)
        await this.buildTrafficSheet(wb, since)
        await this.buildAirQualitySheet(wb, since)
        await this.buildWeatherSheet(wb, since)
        break
      default:
        await this.buildAlertsSheet(wb, since)
    }

    const buf = await wb.xlsx.writeBuffer()
    return Buffer.from(buf)
  }

  // ── CSV ──────────────────────────────────────────────────

  async exportCsv(req: ExportRequest): Promise<Buffer> {
    const since = getPeriodStart(req.period)
    const alerts = await this.prisma.alert.findMany({
      where: { startedAt: { gte: since } },
      orderBy: { startedAt: 'desc' },
    })

    const headers = ['id','type','category','title','severity','sourceName','isActive','startedAt','affectedArea']
    const rows = alerts.map((a: {
      id: string; type: string; category: string; title: string; severity: string
      sourceName: string; isActive: boolean; startedAt: Date; affectedArea?: string | null
    }) => [
      a.id, a.type, a.category, `"${a.title.replace(/"/g, '""')}"`,
      a.severity, a.sourceName, a.isActive, a.startedAt.toISOString(),
      `"${(a.affectedArea ?? '').replace(/"/g, '""')}"`,
    ])

    const csv = [headers.join(','), ...rows.map((r: unknown[]) => r.join(','))].join('\n')
    return Buffer.from(csv, 'utf-8')
  }

  // ── Sheet builders ────────────────────────────────────────

  private styleHeaderRow(sheet: ExcelJS.Worksheet, cols: number) {
    const headerRow = sheet.getRow(1)
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0A0A0F' } }
    headerRow.height = 20
    for (let i = 1; i <= cols; i++) {
      const cell = headerRow.getCell(i)
      cell.alignment = { vertical: 'middle', horizontal: 'left' }
      cell.border = { bottom: { style: 'thin', color: { argb: 'FF00D4AA' } } }
    }
    sheet.autoFilter = { from: 'A1', to: { row: 1, column: cols } }
  }

  private async buildAlertsSheet(wb: ExcelJS.Workbook, since: Date) {
    const alerts = await this.prisma.alert.findMany({
      where: { startedAt: { gte: since } },
      orderBy: { startedAt: 'desc' },
    })

    const sheet = wb.addWorksheet('Alertas')
    sheet.columns = [
      { header: 'ID',         key: 'id',           width: 38 },
      { header: 'Tipo',       key: 'type',          width: 22 },
      { header: 'Categoria',  key: 'category',      width: 14 },
      { header: 'Título',     key: 'title',         width: 45 },
      { header: 'Severidade', key: 'severity',      width: 12 },
      { header: 'Fonte',      key: 'source',        width: 18 },
      { header: 'Ativo',      key: 'active',        width: 8  },
      { header: 'Área Afetada', key: 'area',        width: 30 },
      { header: 'Início',     key: 'start',         width: 20 },
      { header: 'Fim Previsto', key: 'end',         width: 20 },
    ]

    this.styleHeaderRow(sheet, 10)

    for (const a of alerts) {
      const row = sheet.addRow({
        id: a.id, type: a.type, category: a.category, title: a.title,
        severity: a.severity, source: a.sourceName, active: a.isActive ? 'Sim' : 'Não',
        area: a.affectedArea ?? '', start: a.startedAt, end: a.estimatedEndAt ?? '',
      })

      // Color severity cell
      const severityColors: Record<string, string> = {
        critical: 'FFFFE0E0', high: 'FFFDE8D8', medium: 'FFFEF9E7',
        low: 'FFE8F8F5', info: 'FFEAF4FB',
      }
      const sevCell = row.getCell('severity')
      sevCell.fill = {
        type: 'pattern', pattern: 'solid',
        fgColor: { argb: severityColors[a.severity] ?? 'FFFFFFFF' },
      }
    }

    sheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 1 }]
  }

  private async buildTrafficSheet(wb: ExcelJS.Workbook, since: Date) {
    const incidents = await this.prisma.trafficIncident.findMany({
      where: { startedAt: { gte: since } },
      orderBy: { startedAt: 'desc' },
    })

    const sheet = wb.addWorksheet('Trânsito')
    sheet.columns = [
      { header: 'Tipo',           key: 'type',    width: 20 },
      { header: 'Título',         key: 'title',   width: 45 },
      { header: 'Severidade',     key: 'sev',     width: 12 },
      { header: 'Cidade',         key: 'city',    width: 14 },
      { header: 'Vias Afetadas',  key: 'roads',   width: 35 },
      { header: 'Atraso (min)',   key: 'delay',   width: 13 },
      { header: 'Extensão (km)',  key: 'length',  width: 14 },
      { header: 'Início',         key: 'start',   width: 20 },
      { header: 'Ativo',          key: 'active',  width: 8  },
    ]
    this.styleHeaderRow(sheet, 9)
    for (const i of incidents) {
      sheet.addRow({
        type: i.type, title: i.title, sev: i.severity,
        city: i.city ?? 'Maceió', roads: i.affectedRoads.join(', '),
        delay: i.delayMinutes, length: i.lengthKm ? Number(i.lengthKm) : '',
        start: i.startedAt, active: i.isActive ? 'Sim' : 'Não',
      })
    }
  }

  private async buildAirQualitySheet(wb: ExcelJS.Workbook, since: Date) {
    const readings = await this.prisma.airQualityReading.findMany({
      where: { collectedAt: { gte: since } },
      orderBy: { collectedAt: 'desc' },
    })

    const sheet = wb.addWorksheet('Qualidade do Ar')
    sheet.columns = [
      { header: 'Estação', key: 'station', width: 30 },
      { header: 'IQA',     key: 'aqi',     width: 8  },
      { header: 'Categ.',  key: 'cat',     width: 20 },
      { header: 'PM2.5',   key: 'pm25',    width: 10 },
      { header: 'PM10',    key: 'pm10',    width: 10 },
      { header: 'O₃',      key: 'o3',      width: 10 },
      { header: 'NO₂',     key: 'no2',     width: 10 },
      { header: 'Coletado em', key: 'ts',  width: 22 },
    ]
    this.styleHeaderRow(sheet, 8)
    for (const r of readings) {
      sheet.addRow({
        station: r.stationName, aqi: r.aqi, cat: r.category,
        pm25: r.pm25 ? Number(r.pm25) : '', pm10: r.pm10 ? Number(r.pm10) : '',
        o3: r.o3 ? Number(r.o3) : '', no2: r.no2 ? Number(r.no2) : '',
        ts: r.collectedAt,
      })
    }
  }

  private async buildWeatherSheet(wb: ExcelJS.Workbook, since: Date) {
    const snaps = await this.prisma.weatherSnapshot.findMany({
      where: { collectedAt: { gte: since } },
      orderBy: { collectedAt: 'desc' },
      take: 2000,
    })

    const sheet = wb.addWorksheet('Clima')
    sheet.columns = [
      { header: 'Cidade',      key: 'city',  width: 14 },
      { header: 'Temp (°C)',   key: 'temp',  width: 12 },
      { header: 'Umidade (%)', key: 'hum',   width: 14 },
      { header: 'Vento km/h',  key: 'wind',  width: 13 },
      { header: 'Precipit.',   key: 'prec',  width: 12 },
      { header: 'Cód. WMO',    key: 'code',  width: 10 },
      { header: 'UV Index',    key: 'uv',    width: 10 },
      { header: 'Coletado em', key: 'ts',    width: 22 },
    ]
    this.styleHeaderRow(sheet, 8)
    for (const s of snaps) {
      sheet.addRow({
        city: s.city, temp: s.temperature ? Number(s.temperature) : '',
        hum: s.humidity, wind: s.windSpeed ? Number(s.windSpeed) : '',
        prec: s.precipitation ? Number(s.precipitation) : '',
        code: s.weatherCode, uv: s.uvIndex, ts: s.collectedAt,
      })
    }
  }
}
