import { Card, CardHeader, Badge, SectionHeader, StatRow } from '@/components/ui'
import { AqiGauge } from '@/components/charts/AqiGauge'
import { getMockAirQuality, MOCK_DATA_SOURCES } from '@/lib/mock/data'
import { formatRelative, AQI_CATEGORIES } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Qualidade do Ar' }

export default async function QualidadeArPage() {
  const reading = getMockAirQuality()
  const source = MOCK_DATA_SOURCES.find((s) => s.id === 'openaq')

  const categoryConfig = AQI_CATEGORIES[reading.category]

  // Health recommendations per category
  const HEALTH_RECOMMENDATIONS: Record<string, { sensitive: string; general: string }> = {
    good: {
      sensitive: 'Qualidade do ar é satisfatória. Nenhuma precaução necessária.',
      general: 'Condições ideais para atividades ao ar livre.',
    },
    moderate: {
      sensitive: 'Pessoas muito sensíveis devem considerar reduzir esforço prolongado ao ar livre.',
      general: 'Qualidade aceitável para a maioria das pessoas.',
    },
    'unhealthy-sensitive': {
      sensitive: 'Reduzir atividade física prolongada ao ar livre.',
      general: 'Pessoas saudáveis não são afetadas. Grupos sensíveis devem tomar cuidado.',
    },
    unhealthy: {
      sensitive: 'Evitar toda atividade física ao ar livre.',
      general: 'Todos podem começar a sentir efeitos. Reduzir exposição prolongada.',
    },
    'very-unhealthy': {
      sensitive: 'Permanecer em ambientes fechados. Usar máscara PFF2 se precisar sair.',
      general: 'Evitar atividades ao ar livre. Grupos sensíveis devem ficar dentro de casa.',
    },
    hazardous: {
      sensitive: 'Emergência de saúde. Permanecer em ambientes fechados com purificador de ar.',
      general: 'Todos devem evitar qualquer atividade ao ar livre.',
    },
  }

  const recommendations = HEALTH_RECOMMENDATIONS[reading.category] ?? HEALTH_RECOMMENDATIONS['good']!

  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <SectionHeader
        title="Qualidade do Ar"
        subtitle={`OpenAQ API · ${reading.stationName} · Atualização a cada hora`}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Gauge + pollutants */}
        <Card className="lg:col-span-1">
          <CardHeader
            title="Índice de Qualidade do Ar"
            subtitle="IQA · Escala CONAMA 03/90"
            badge={
              <Badge
                variant={reading.aqi <= 50 ? 'brand' : reading.aqi <= 100 ? 'warning' : 'danger'}
              >
                {categoryConfig.label}
              </Badge>
            }
          />
          <div className="p-4">
            <AqiGauge reading={reading} />
          </div>
        </Card>

        {/* Details panel */}
        <div className="space-y-4 lg:col-span-2">
          {/* Health recommendations */}
          <Card className="p-4">
            <p className="mb-3 text-sm font-semibold text-primary">Recomendações de Saúde</p>
            <div className="space-y-3">
              <div className="rounded-lg bg-surface-panel p-3">
                <p className="mb-1 text-2xs font-semibold uppercase tracking-wide text-tertiary">
                  Grupos sensíveis
                </p>
                <p className="text-xs text-secondary">{recommendations.sensitive}</p>
              </div>
              <div className="rounded-lg bg-surface-panel p-3">
                <p className="mb-1 text-2xs font-semibold uppercase tracking-wide text-tertiary">
                  População geral
                </p>
                <p className="text-xs text-secondary">{recommendations.general}</p>
              </div>
            </div>
          </Card>

          {/* IQA Scale reference */}
          <Card className="p-4">
            <p className="mb-3 text-sm font-semibold text-primary">Escala IQA</p>
            <div className="space-y-1.5">
              {(Object.entries(AQI_CATEGORIES) as [string, { label: string; range: [number, number]; color: string }][]).map(
                ([key, cfg]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-lg px-2.5 py-1.5"
                    style={{
                      background: key === reading.category ? `${cfg.color}12` : 'transparent',
                      border: key === reading.category ? `1px solid ${cfg.color}30` : '1px solid transparent',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ background: cfg.color }} />
                      <span className="text-xs" style={{ color: key === reading.category ? cfg.color : 'var(--text-secondary)' }}>
                        {cfg.label}
                      </span>
                    </div>
                    <span className="font-mono text-2xs text-tertiary">
                      {cfg.range[0]}–{cfg.range[1]}
                    </span>
                  </div>
                ),
              )}
            </div>
          </Card>

          {/* Source info */}
          {source && (
            <Card className="p-4">
              <p className="mb-2 text-sm font-semibold text-primary">Fonte dos Dados</p>
              <div className="space-y-1.5">
                <StatRow label="Provedor" value={source.name} />
                <StatRow label="Última atualização" value={formatRelative(reading.updatedAt)} />
                <StatRow
                  label="Cache TTL"
                  value={`${source.cacheTtlSeconds / 60} minutos`}
                />
                <StatRow label="Estação" value={reading.stationName} />
                <StatRow
                  label="Coordenadas"
                  value={`${reading.location.lat.toFixed(3)}, ${reading.location.lng.toFixed(3)}`}
                />
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
