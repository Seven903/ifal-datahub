'use client'

import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts'
import { AQI_CATEGORIES, getAqiColor } from '@/lib/utils'
import type { AirQualityReading } from '@/types'

interface AqiGaugeProps {
  reading: AirQualityReading
}

export function AqiGauge({ reading }: AqiGaugeProps) {
  const categoryConfig = AQI_CATEGORIES[reading.category]
  const color = getAqiColor(reading.category)
  const maxAqi = 300
  const percentage = Math.min((reading.aqi / maxAqi) * 100, 100)

  const gaugeData = [{ value: percentage, fill: color }]

  return (
    <div className="flex flex-col items-center">
      {/* Gauge */}
      <div className="relative h-[120px] w-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="80%"
            innerRadius="70%"
            outerRadius="100%"
            startAngle={180}
            endAngle={0}
            data={gaugeData}
            barSize={12}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            {/* Background track */}
            <RadialBar
              dataKey="value"
              cornerRadius={6}
              background={{ fill: 'rgba(255,255,255,0.05)' }}
              data={[{ value: 100 }]}
            />
            {/* Value arc */}
            <RadialBar
              dataKey="value"
              cornerRadius={6}
              data={gaugeData}
            />
          </RadialBarChart>
        </ResponsiveContainer>

        {/* Center value */}
        <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
          <p className="text-3xl font-bold tabular-nums leading-none" style={{ color }}>
            {reading.aqi}
          </p>
          <p className="text-2xs text-secondary">IQA</p>
        </div>
      </div>

      <p className="mt-1 text-sm font-medium" style={{ color }}>
        {categoryConfig.label}
      </p>
      <p className="text-xs text-secondary">{reading.stationName}</p>

      {/* Pollutant grid */}
      <div className="mt-4 w-full space-y-1.5">
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
          <PollutantItem label="PM2.5" value={reading.pm25} unit="µg/m³" threshold={35} />
          <PollutantItem label="PM10" value={reading.pm10} unit="µg/m³" threshold={75} />
          <PollutantItem label="O₃" value={reading.o3} unit="µg/m³" threshold={100} />
          <PollutantItem label="NO₂" value={reading.no2} unit="µg/m³" threshold={40} />
          <PollutantItem label="SO₂" value={reading.so2} unit="µg/m³" threshold={20} />
          <PollutantItem label="CO" value={reading.co} unit="ppm" threshold={4} />
        </div>
      </div>
    </div>
  )
}

function PollutantItem({
  label,
  value,
  unit,
  threshold,
}: {
  label: string
  value: number
  unit: string
  threshold: number
}) {
  const ratio = value / threshold
  const color =
    ratio <= 0.5 ? 'var(--brand)' : ratio <= 0.8 ? 'var(--warning)' : 'var(--danger)'

  return (
    <div className="rounded-lg bg-surface-panel p-2">
      <p className="text-2xs text-tertiary">{label}</p>
      <p className="mt-0.5 text-xs font-semibold tabular-nums" style={{ color }}>
        {value} <span className="text-2xs font-normal text-tertiary">{unit}</span>
      </p>
    </div>
  )
}
