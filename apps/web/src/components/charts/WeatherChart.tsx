'use client'

import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { WeatherHourly } from '@/types'

interface WeatherChartProps {
  data: WeatherHourly[]
  showHumidity?: boolean
  showPrecipitation?: boolean
  height?: number
}

interface TooltipPayloadItem {
  name: string
  value: number
  color: string
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null

  return (
    <div
      className="min-w-[140px] rounded-lg border border-surface-border bg-surface-card p-3 shadow-xl"
      role="tooltip"
    >
      <p className="mb-2 text-xs font-medium text-secondary">
        {label ? format(new Date(label), "HH'h' · dd/MM", { locale: ptBR }) : ''}
      </p>
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-3 rounded-full" style={{ background: entry.color }} />
            <span className="text-xs text-secondary">{entry.name}</span>
          </div>
          <span className="text-xs font-medium tabular-nums text-primary">{entry.value}</span>
        </div>
      ))}
    </div>
  )
}

export function WeatherChart({
  data,
  showHumidity = true,
  showPrecipitation = false,
  height = 200,
}: WeatherChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
        <defs>
          <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#FFB84D" stopOpacity={0.15} />
            <stop offset="95%" stopColor="#FFB84D" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="precipGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#4DA9FF" stopOpacity={0.2} />
            <stop offset="95%" stopColor="#4DA9FF" stopOpacity={0} />
          </linearGradient>
        </defs>

        <CartesianGrid strokeDasharray="4 4" vertical={false} />

        <XAxis
          dataKey="time"
          tickFormatter={(v: string) => format(new Date(v), 'HH\'h\'', { locale: ptBR })}
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          interval={3}
        />

        <YAxis
          yAxisId="temp"
          domain={['auto', 'auto']}
          tickFormatter={(v: number) => `${v}°`}
          tick={{ fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          width={30}
        />

        {showHumidity && (
          <YAxis
            yAxisId="humidity"
            orientation="right"
            domain={[0, 100]}
            tickFormatter={(v: number) => `${v}%`}
            tick={{ fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={30}
          />
        )}

        <Tooltip content={<CustomTooltip />} />

        <Legend
          wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
          iconType="plainline"
          iconSize={16}
        />

        {/* Temperature area */}
        <Area
          yAxisId="temp"
          type="monotone"
          dataKey="temperature"
          name="Temperatura (°C)"
          stroke="#FFB84D"
          strokeWidth={2}
          fill="url(#tempGradient)"
          dot={false}
          activeDot={{ r: 4, fill: '#FFB84D', strokeWidth: 0 }}
        />

        {/* Humidity line */}
        {showHumidity && (
          <Line
            yAxisId="humidity"
            type="monotone"
            dataKey="humidity"
            name="Umidade (%)"
            stroke="#4DA9FF"
            strokeWidth={1.5}
            strokeDasharray="4 2"
            dot={false}
            activeDot={{ r: 3, fill: '#4DA9FF', strokeWidth: 0 }}
          />
        )}

        {/* Precipitation bars */}
        {showPrecipitation && (
          <Area
            yAxisId="temp"
            type="monotone"
            dataKey="precipitation"
            name="Chuva (mm)"
            stroke="#4DA9FF"
            strokeWidth={1}
            fill="url(#precipGradient)"
            dot={false}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  )
}
