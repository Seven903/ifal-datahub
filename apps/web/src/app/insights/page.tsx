import { Lightbulb, GitMerge, TrendingUp, Zap } from 'lucide-react'
import { Card, CardHeader, Badge, SectionHeader, KpiCard } from '@/components/ui'
import { InsightsList } from '@/components/dashboard/InsightsList'
import { MOCK_INSIGHTS } from '@/lib/mock/data'
import type { Metadata } from 'next'
import type { InsightType } from '@/types'

export const metadata: Metadata = { title: 'Insights IA' }

const TYPE_META: Record<InsightType, { label: string; description: string }> = {
  correlation:  { label: 'Correlação',   description: 'Relação entre duas ou mais variáveis' },
  anomaly:      { label: 'Anomalia',     description: 'Desvio estatístico do padrão esperado' },
  trend:        { label: 'Tendência',    description: 'Direção persistente ao longo do tempo' },
  prediction:   { label: 'Previsão',     description: 'Projeção baseada em dados históricos' },
  comparison:   { label: 'Comparação',   description: 'Contraste entre períodos ou locais' },
  ranking:      { label: 'Ranking',      description: 'Ordenação relativa de métricas' },
}

export default function InsightsPage() {
  const insights = MOCK_INSIGHTS
  const avgConfidence = Math.round(
    (insights.reduce((s, i) => s + i.confidence, 0) / insights.length) * 100,
  )

  const byType = (Object.keys(TYPE_META) as InsightType[])
    .map((t) => ({ type: t, ...TYPE_META[t], count: insights.filter((i) => i.type === t).length }))
    .filter((g) => g.count > 0)

  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <SectionHeader
        title="Insights Inteligentes"
        subtitle="Gerados por análise de padrões, correlações e séries históricas"
      />

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard
          label="Insights Gerados"
          value={insights.length}
          icon={<Lightbulb size={14} className="text-brand" />}
          iconBg="bg-brand-dim"
          valueColor="text-brand"
        />
        <KpiCard
          label="Correlações"
          value={insights.filter((i) => i.type === 'correlation').length}
          icon={<GitMerge size={14} className="text-info" />}
          iconBg="bg-info/10"
          valueColor="text-info"
        />
        <KpiCard
          label="Anomalias"
          value={insights.filter((i) => i.type === 'anomaly').length}
          icon={<Zap size={14} className="text-warning" />}
          iconBg="bg-warning/10"
          valueColor="text-warning"
        />
        <KpiCard
          label="Confiança Média"
          value={`${avgConfidence}%`}
          icon={<TrendingUp size={14} className="text-brand" />}
          iconBg="bg-brand-dim"
          valueColor="text-brand"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Main insights list */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader
              title="Todos os Insights"
              badge={<Badge variant="info">{insights.length}</Badge>}
            />
            <div className="p-4">
              <InsightsList insights={insights} />
            </div>
          </Card>
        </div>

        {/* Right panel: type legend + methodology */}
        <div className="space-y-4">
          <Card className="p-4">
            <p className="mb-3 text-sm font-semibold text-primary">Tipos de Análise</p>
            <div className="space-y-2">
              {byType.map(({ type, label, description, count }) => (
                <div key={type} className="rounded-lg bg-surface-panel p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-primary">{label}</span>
                    <Badge variant="default">{count}</Badge>
                  </div>
                  <p className="mt-0.5 text-2xs text-tertiary">{description}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <p className="mb-3 text-sm font-semibold text-primary">Metodologia</p>
            <div className="space-y-2 text-xs text-secondary">
              {[
                'Correlação de Pearson entre séries temporais',
                'Z-score para detecção de anomalias (±2σ)',
                'Regressão linear para tendências de curto prazo',
                'Janela deslizante de 7 e 30 dias',
                'Score de confiança por volume de dados disponível',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2">
                  <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand" />
                  {item}
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <p className="mb-2 text-sm font-semibold text-primary">Próximas análises</p>
            <p className="text-xs text-secondary">
              Cruzamento chuva × alagamentos, análise de qualidade do ar por faixa
              horária e comparativo mensal de temperatura estão planejados para a
              <span className="text-brand"> Fase 2</span> do projeto.
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
