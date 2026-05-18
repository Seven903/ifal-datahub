import { Sun, Wind, AlertTriangle, Plug } from 'lucide-react'
import { Card, CardHeader, KpiCard, SectionHeader, Badge } from '@/components/ui'
import { WeatherChart } from '@/components/charts/WeatherChart'
import { AqiGauge } from '@/components/charts/AqiGauge'
import { AlertList } from '@/components/alerts/AlertList'
import { DataSourcesGrid } from '@/components/dashboard/DataSourcesGrid'
import { InsightsList } from '@/components/dashboard/InsightsList'
import {
  getMockWeather,
  getMockAirQuality,
  getMockKpis,
  MOCK_ALERTS,
  MOCK_INSIGHTS,
  MOCK_DATA_SOURCES,
} from '@/lib/mock/data'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Visão Geral',
}

// In a real app, these would be Server Component fetch() calls with revalidate
async function getDashboardData() {
  const weather = getMockWeather()
  const airQuality = getMockAirQuality()
  const kpis = getMockKpis()
  const activeAlerts = MOCK_ALERTS.filter((a) => a.isActive)
  const sources = MOCK_DATA_SOURCES

  return { weather, airQuality, kpis, activeAlerts, sources }
}

export default async function DashboardPage() {
  const { weather, airQuality, kpis, activeAlerts, sources } = await getDashboardData()

  const kpiIcons = [
    <Sun key="sun" size={14} className="text-warning" />,
    <Wind key="wind" size={14} className="text-brand" />,
    <AlertTriangle key="alert" size={14} className="text-danger" />,
    <Plug key="plug" size={14} className="text-info" />,
  ]

  const kpiColors = ['text-primary', 'text-brand', 'text-danger', 'text-info']
  const kpiBgs = ['bg-warning/10', 'bg-brand-dim', 'bg-danger/10', 'bg-info/10']

  return (
    <div className="mx-auto max-w-screen-2xl space-y-5">
      {/* KPI Grid */}
      <section aria-label="Indicadores principais">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((kpi, i) => (
            <KpiCard
              key={kpi.id}
              label={kpi.label}
              value={kpi.value}
              delta={kpi.delta}
              icon={kpiIcons[i]}
              iconBg={kpiBgs[i]}
              valueColor={kpiColors[i]}
            />
          ))}
        </div>
      </section>

      {/* Main Charts Row */}
      <section aria-label="Gráficos de clima e qualidade do ar" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Temperature / Humidity chart */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Temperatura & Umidade – 24h"
            subtitle="Open-Meteo · Maceió, AL"
            badge={<Badge variant="brand" dot>Ao vivo</Badge>}
          />
          <div className="p-4 pt-2">
            <WeatherChart data={weather.hourly} height={200} />
          </div>
        </Card>

        {/* AQI Gauge */}
        <Card>
          <CardHeader
            title="Qualidade do Ar"
            subtitle={`IQA · ${airQuality.stationName}`}
            badge={<Badge variant="brand">Muito Bom</Badge>}
          />
          <div className="p-4">
            <AqiGauge reading={airQuality} />
          </div>
        </Card>
      </section>

      {/* Alerts + Insights Row */}
      <section aria-label="Alertas e insights" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Active Alerts */}
        <Card>
          <CardHeader
            title="Alertas Ativos"
            subtitle="Últimas 24 horas · Maceió e região"
            badge={
              <Badge variant="danger" dot>
                {activeAlerts.length} ativos
              </Badge>
            }
          />
          <AlertList alerts={activeAlerts} compact maxItems={6} />
        </Card>

        {/* Insights */}
        <Card>
          <CardHeader
            title="Insights Inteligentes"
            subtitle="Gerados por análise de padrões e correlações"
            badge={<Badge variant="info">{MOCK_INSIGHTS.length} insights</Badge>}
          />
          <div className="p-4">
            <InsightsList insights={MOCK_INSIGHTS} />
          </div>
        </Card>
      </section>

      {/* Data Sources */}
      <section aria-label="Status das fontes de dados">
        <SectionHeader
          title="Fontes de Dados"
          subtitle={`${sources.filter((s) => s.status === 'online').length}/${sources.length} online`}
        />
        <div className="mt-3">
          <DataSourcesGrid sources={sources} />
        </div>
      </section>
    </div>
  )
}
