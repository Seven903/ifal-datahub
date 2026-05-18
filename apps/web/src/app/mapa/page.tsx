'use client'

import { useState } from 'react'
import { Map, Layers, AlertTriangle, Car, Cloud, Wind } from 'lucide-react'
import { Card, CardHeader, Badge, SectionHeader } from '@/components/ui'
import { MOCK_ALERTS, MOCK_TRAFFIC_INCIDENTS } from '@/lib/mock/data'
import { cn, formatRelative, getSeverityConfig } from '@/lib/utils'

type MapLayer = 'alerts' | 'traffic' | 'weather' | 'air'

const LAYERS: { id: MapLayer; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
  { id: 'alerts',  label: 'Alertas',   icon: AlertTriangle },
  { id: 'traffic', label: 'Trânsito',  icon: Car },
  { id: 'weather', label: 'Clima',     icon: Cloud },
  { id: 'air',     label: 'Qualidade do Ar', icon: Wind },
]

// Approximate screen coords for key Maceió locations (SVG 600×400 canvas)
const MAP_POINTS = [
  { id: 'centro',         label: 'Centro',          x: 300, y: 220, layer: 'weather' as MapLayer, severity: 'info'     as const, detail: 'T: 28°C · IQA: 42' },
  { id: 'zona-norte',     label: 'Zona Norte',      x: 230, y: 110, layer: 'alerts'  as MapLayer, severity: 'critical' as const, detail: 'Chuva intensa prevista' },
  { id: 'av-fernandes',   label: 'Av. Fernandes',   x: 355, y: 195, layer: 'traffic' as MapLayer, severity: 'medium'   as const, detail: 'Lentidão 4,2 km' },
  { id: 'br101-km12',     label: 'BR-101 km 12',    x: 175, y: 145, layer: 'traffic' as MapLayer, severity: 'high'     as const, detail: 'Acidente · faixa interditada' },
  { id: 'ponta-da-terra', label: 'Ponta da Terra',  x: 395, y: 295, layer: 'weather' as MapLayer, severity: 'medium'   as const, detail: 'Vento: 62 km/h' },
  { id: 'tabuleiro',      label: 'Tabuleiro',       x: 190, y: 200, layer: 'air'     as MapLayer, severity: 'info'     as const, detail: 'IQA: 38 · Bom' },
  { id: 'benedito',       label: 'Benedito Bentes', x: 215, y: 85,  layer: 'alerts'  as MapLayer, severity: 'high'     as const, detail: 'Risco de alagamento' },
  { id: 'pajucara',       label: 'Pajuçara',        x: 420, y: 260, layer: 'weather' as MapLayer, severity: 'info'     as const, detail: 'T: 27°C · Ensolarado' },
]

const SEVERITY_COLOR: Record<string, string> = {
  critical: '#FF6B6B',
  high:     '#FF8C42',
  medium:   '#FFB84D',
  low:      '#4DA9FF',
  info:     '#00D4AA',
}

export default function MapaPage() {
  const [activeLayers, setActiveLayers] = useState<Set<MapLayer>>(
    new Set(['alerts', 'traffic']),
  )
  const [selectedPoint, setSelectedPoint] = useState<string | null>(null)

  function toggleLayer(layer: MapLayer) {
    setActiveLayers((prev) => {
      const next = new Set(prev)
      next.has(layer) ? next.delete(layer) : next.add(layer)
      return next
    })
  }

  const visiblePoints = MAP_POINTS.filter((p) => activeLayers.has(p.layer))
  const selected = MAP_POINTS.find((p) => p.id === selectedPoint)
  const activeAlerts = MOCK_ALERTS.filter((a) => a.isActive)

  return (
    <div className="mx-auto max-w-screen-xl space-y-5">
      <SectionHeader
        title="Mapa Urbano"
        subtitle="Maceió, AL · Incidentes e condições em tempo real"
      />

      {/* Layer toggles */}
      <div className="flex flex-wrap items-center gap-2">
        <Layers size={14} className="text-tertiary" />
        <span className="text-xs text-secondary">Camadas:</span>
        {LAYERS.map((layer) => {
          const IconComponent = layer.icon
          const active = activeLayers.has(layer.id)
          return (
            <button
              key={layer.id}
              onClick={() => toggleLayer(layer.id)}
              className={cn(
                'flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition-all',
                active
                  ? 'border-brand bg-brand-dim text-brand'
                  : 'border-surface-border bg-surface-panel text-secondary hover:text-primary',
              )}
            >
              <IconComponent size={12} />
              {layer.label}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* SVG Map */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Mapa de Ocorrências"
            subtitle="Coordenadas aproximadas · Dados em tempo real"
            badge={<Badge variant="brand" dot>Ao vivo</Badge>}
          />
          <div className="relative overflow-hidden rounded-b-xl bg-[#0C0C18]">
            <svg
              viewBox="0 0 600 400"
              className="w-full"
              role="img"
              aria-label="Mapa de Maceió com pontos de ocorrências"
            >
              {/* ── Grid ── */}
              {[100, 200, 300, 400, 500].map((x) => (
                <line key={`vg-${x}`} x1={x} y1={0} x2={x} y2={400}
                  stroke="rgba(255,255,255,0.03)" strokeWidth={1} />
              ))}
              {[100, 200, 300].map((y) => (
                <line key={`hg-${y}`} x1={0} y1={y} x2={600} y2={y}
                  stroke="rgba(255,255,255,0.03)" strokeWidth={1} />
              ))}

              {/* ── Lagoa Mundaú (schematic) ── */}
              <ellipse cx={280} cy={370} rx={220} ry={45}
                fill="rgba(77,169,255,0.06)" stroke="rgba(77,169,255,0.12)" strokeWidth={1} />
              <text x={280} y={374} textAnchor="middle" fontSize={9}
                fill="rgba(77,169,255,0.35)" fontFamily="system-ui">
                Lagoa Mundaú
              </text>

              {/* ── Ocean hint ── */}
              <rect x={450} y={0} width={150} height={400}
                fill="rgba(77,169,255,0.04)" />
              <text x={510} y={200} textAnchor="middle" fontSize={9}
                fill="rgba(77,169,255,0.2)" fontFamily="system-ui" transform="rotate(-90,510,200)">
                Oceano Atlântico
              </text>

              {/* ── Road hints ── */}
              <line x1={0} y1={200} x2={600} y2={200}
                stroke="rgba(255,255,255,0.04)" strokeWidth={2} />
              <line x1={300} y1={0} x2={300} y2={400}
                stroke="rgba(255,255,255,0.04)" strokeWidth={2} />
              <path d="M 100 0 L 200 400" stroke="rgba(255,255,255,0.03)" strokeWidth={1.5} />

              {/* ── Road labels ── */}
              <text x={350} y={196} fontSize={8} fill="rgba(255,255,255,0.18)" fontFamily="system-ui">
                Av. Fernandes Lima
              </text>
              <text x={120} y={160} fontSize={8} fill="rgba(255,255,255,0.18)" fontFamily="system-ui" transform="rotate(-75,120,160)">
                BR-101
              </text>

              {/* ── Incident points ── */}
              {visiblePoints.map((point) => {
                const color = SEVERITY_COLOR[point.severity] ?? '#8A8880'
                const isSelected = selectedPoint === point.id
                return (
                  <g
                    key={point.id}
                    onClick={() => setSelectedPoint(isSelected ? null : point.id)}
                    className="cursor-pointer"
                    role="button"
                    aria-label={`${point.label}: ${point.detail}`}
                  >
                    {/* Pulse ring */}
                    {(point.severity === 'critical' || point.severity === 'high') && (
                      <circle
                        cx={point.x} cy={point.y} r={isSelected ? 18 : 14}
                        fill="none" stroke={color} strokeWidth={1} opacity={0.3}
                      >
                        <animate attributeName="r" values="10;22;10" dur="2.5s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.4;0;0.4" dur="2.5s" repeatCount="indefinite" />
                      </circle>
                    )}

                    {/* Dot */}
                    <circle
                      cx={point.x} cy={point.y}
                      r={isSelected ? 8 : 6}
                      fill={color}
                      fillOpacity={0.9}
                      stroke={isSelected ? '#fff' : 'transparent'}
                      strokeWidth={2}
                    />

                    {/* Label */}
                    <text
                      x={point.x} y={point.y - 11}
                      textAnchor="middle"
                      fontSize={isSelected ? 10 : 8}
                      fill={color}
                      fontFamily="system-ui"
                      fontWeight={isSelected ? '600' : '400'}
                    >
                      {point.label}
                    </text>
                  </g>
                )
              })}

              {/* ── Coords label ── */}
              <text x={8} y={394} fontSize={8} fill="rgba(255,255,255,0.2)"
                fontFamily="'JetBrains Mono',monospace">
                9.665° S  35.735° O
              </text>
            </svg>

            {/* Selected point tooltip */}
            {selected && (
              <div className="absolute bottom-4 left-4 rounded-lg border border-surface-border bg-surface-card p-3 shadow-xl">
                <p className="text-xs font-semibold text-primary">{selected.label}</p>
                <p className="mt-0.5 text-2xs text-secondary">{selected.detail}</p>
                <p className="mt-1 text-2xs capitalize text-tertiary">
                  Camada: {LAYERS.find((l) => l.id === selected.layer)?.label}
                </p>
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap gap-3 border-t border-surface-border px-4 py-2.5">
            {(['critical', 'high', 'medium', 'info'] as const).map((sev) => (
              <div key={sev} className="flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full" style={{ background: SEVERITY_COLOR[sev] }} />
                <span className="text-2xs text-tertiary capitalize">
                  {{ critical: 'Crítico', high: 'Alto', medium: 'Médio', info: 'Normal' }[sev]}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Right panel: active alerts for map */}
        <Card>
          <CardHeader
            title="Ocorrências no Mapa"
            badge={<Badge variant="danger">{visiblePoints.length}</Badge>}
          />
          <div className="divide-y divide-surface-border">
            {visiblePoints.length === 0 && (
              <p className="py-8 text-center text-xs text-tertiary">
                Nenhuma camada selecionada
              </p>
            )}
            {visiblePoints.map((point) => {
              const color = SEVERITY_COLOR[point.severity] ?? '#8A8880'
              return (
                <button
                  key={point.id}
                  onClick={() => setSelectedPoint(
                    selectedPoint === point.id ? null : point.id,
                  )}
                  className={cn(
                    'flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-panel',
                    selectedPoint === point.id && 'bg-surface-panel',
                  )}
                >
                  <div className="mt-1 h-2 w-2 flex-shrink-0 rounded-full" style={{ background: color }} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-primary">{point.label}</p>
                    <p className="text-2xs text-secondary">{point.detail}</p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Active alerts summary */}
          <div className="border-t border-surface-border p-3">
            <p className="mb-2 text-2xs font-semibold uppercase tracking-wide text-tertiary">
              Alertas ativos
            </p>
            <div className="space-y-1">
              {activeAlerts.slice(0, 4).map((alert) => {
                const cfg = getSeverityConfig(alert.severity)
                return (
                  <div key={alert.id} className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 flex-shrink-0 rounded-full" style={{ background: cfg.color }} />
                    <p className="truncate text-2xs text-secondary">{alert.title}</p>
                  </div>
                )
              })}
              {activeAlerts.length > 4 && (
                <p className="text-2xs text-tertiary">+{activeAlerts.length - 4} outros</p>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
