'use client'

import { useState } from 'react'
import { Download, FileText, FileSpreadsheet, Calendar, Filter } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import { Card, CardHeader, Badge, SectionHeader } from '@/components/ui'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

// ─── Mock report data ──────────────────────────────────────

const WEEKLY_SUMMARY = Array.from({ length: 7 }, (_, i) => {
  const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
  return {
    day: days[i] ?? '',
    tempMax: parseFloat((26 + Math.random() * 6).toFixed(1)),
    tempMin: parseFloat((19 + Math.random() * 4).toFixed(1)),
    precipitation: parseFloat((Math.random() > 0.6 ? Math.random() * 25 : 0).toFixed(1)),
    aqi: Math.round(35 + Math.random() * 40),
    alerts: Math.floor(Math.random() * 5),
  }
})

const REPORT_TEMPLATES = [
  {
    id: 'daily-summary',
    title: 'Resumo Diário',
    description: 'Clima, qualidade do ar e alertas das últimas 24 horas',
    icon: FileText,
    badge: 'PDF',
    badgeVariant: 'danger' as const,
  },
  {
    id: 'weekly-climate',
    title: 'Relatório Climático Semanal',
    description: 'Temperatura, umidade, precipitação e tendências dos últimos 7 dias',
    icon: FileText,
    badge: 'PDF',
    badgeVariant: 'danger' as const,
  },
  {
    id: 'traffic-incidents',
    title: 'Ocorrências de Trânsito',
    description: 'Histórico de incidentes, congestionamentos e obras por período',
    icon: FileSpreadsheet,
    badge: 'XLSX',
    badgeVariant: 'brand' as const,
  },
  {
    id: 'air-quality-monthly',
    title: 'Qualidade do Ar — Mensal',
    description: 'IQA diário, poluentes e comparativo com meses anteriores',
    icon: FileSpreadsheet,
    badge: 'XLSX',
    badgeVariant: 'brand' as const,
  },
  {
    id: 'alerts-log',
    title: 'Log de Alertas',
    description: 'Todos os alertas emitidos no período com detalhes e fontes',
    icon: FileSpreadsheet,
    badge: 'XLSX',
    badgeVariant: 'brand' as const,
  },
  {
    id: 'full-export',
    title: 'Exportação Completa',
    description: 'Todos os dados coletados no período em formato estruturado',
    icon: FileSpreadsheet,
    badge: 'CSV',
    badgeVariant: 'info' as const,
  },
]

type Period = '7d' | '30d' | '90d' | 'custom'

export default function RelatoriosPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<Period>('7d')
  const [generating, setGenerating] = useState<string | null>(null)

  async function handleGenerate(templateId: string, templateTitle: string) {
    setGenerating(templateId)
    await new Promise((r) => setTimeout(r, 1500))
    setGenerating(null)
    toast.success(`Relatório gerado`, {
      description: `"${templateTitle}" está pronto para download.`,
    })
  }

  const PERIODS: { value: Period; label: string }[] = [
    { value: '7d', label: 'Últimos 7 dias' },
    { value: '30d', label: 'Últimos 30 dias' },
    { value: '90d', label: 'Últimos 90 dias' },
    { value: 'custom', label: 'Período customizado' },
  ]

  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <SectionHeader
        title="Relatórios"
        subtitle="Gere e exporte relatórios em PDF, Excel ou CSV"
      />

      {/* Period selector */}
      <div className="flex flex-wrap items-center gap-2">
        <Calendar size={14} className="text-tertiary" />
        <span className="text-xs text-secondary">Período:</span>
        {PERIODS.map((p) => (
          <button
            key={p.value}
            onClick={() => setSelectedPeriod(p.value)}
            className={cn(
              'rounded-lg border px-3 py-1.5 text-xs transition-all',
              selectedPeriod === p.value
                ? 'border-brand bg-brand-dim text-brand'
                : 'border-surface-border bg-surface-panel text-secondary hover:text-primary',
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Visual summary chart */}
      <Card>
        <CardHeader
          title="Resumo Visual — Últimos 7 dias"
          subtitle="Temperatura máx/mín · Alertas por dia"
          badge={<Badge variant="default">Prévia</Badge>}
        />
        <div className="p-4 pt-2">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={WEEKLY_SUMMARY} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} width={30} />
              <Tooltip
                contentStyle={{
                  background: 'var(--surface-card)',
                  border: '1px solid var(--surface-border)',
                  borderRadius: '8px',
                  fontSize: '11px',
                  color: 'var(--text-primary)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar dataKey="tempMax" name="Temp. Máx (°C)" fill="#FFB84D" radius={[3, 3, 0, 0]} maxBarSize={24} />
              <Bar dataKey="tempMin" name="Temp. Mín (°C)" fill="#4DA9FF" radius={[3, 3, 0, 0]} maxBarSize={24} />
              <Bar dataKey="alerts" name="Alertas" fill="#FF6B6B" radius={[3, 3, 0, 0]} maxBarSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Report templates grid */}
      <div>
        <p className="mb-3 text-sm font-semibold text-primary">
          Modelos de Relatório
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {REPORT_TEMPLATES.map((template) => {
            const IconComponent = template.icon
            const isGenerating = generating === template.id
            return (
              <Card
                key={template.id}
                className="flex flex-col p-4 transition-colors hover:border-surface-border-hover"
              >
                <div className="mb-3 flex items-start gap-3">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-surface-panel">
                    <IconComponent size={16} className="text-secondary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-primary">{template.title}</p>
                      <Badge variant={template.badgeVariant}>{template.badge}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-secondary">{template.description}</p>
                  </div>
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-surface-border pt-3">
                  <span className="text-2xs text-tertiary">
                    {selectedPeriod === '7d' ? 'Últimos 7 dias'
                      : selectedPeriod === '30d' ? 'Últimos 30 dias'
                      : selectedPeriod === '90d' ? 'Últimos 90 dias'
                      : 'Período customizado'}
                  </span>
                  <button
                    onClick={() => handleGenerate(template.id, template.title)}
                    disabled={isGenerating}
                    className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-black transition-all hover:bg-brand-300 disabled:opacity-60"
                  >
                    <Download size={11} className={cn(isGenerating && 'animate-bounce')} />
                    {isGenerating ? 'Gerando...' : 'Gerar'}
                  </button>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
