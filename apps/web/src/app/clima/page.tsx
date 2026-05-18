import { Card, CardHeader, Badge, StatRow, SectionHeader } from '@/components/ui'
import { WeatherChart } from '@/components/charts/WeatherChart'
import { getMockWeather } from '@/lib/mock/data'
import { getWeatherInfo, formatDate } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Clima' }

export default async function ClimaPage() {
  const weather = getMockWeather()
  const { current, daily } = weather

  return (
    <div className="mx-auto max-w-screen-2xl space-y-5">
      <SectionHeader title="Clima" subtitle="Open-Meteo API · Maceió, AL · Atualização a cada 15 minutos" />

      {/* Current conditions */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Temperatura', value: `${current.temperature}°C`, sub: `Sensação: ${current.feelsLike}°C` },
          { label: 'Umidade', value: `${current.humidity}%`, sub: 'Relativa' },
          { label: 'Vento', value: `${current.windSpeed} km/h`, sub: `Dir. ${current.windDirection}°` },
          { label: 'UV Index', value: current.uvIndex, sub: current.uvIndex >= 8 ? 'Muito alto' : current.uvIndex >= 6 ? 'Alto' : 'Moderado' },
          { label: 'Pressão', value: `${current.pressure} hPa`, sub: 'Nível do mar' },
          { label: 'Visibilidade', value: `${current.visibility} km`, sub: 'Horizontal' },
          { label: 'Nebulosidade', value: `${current.cloudCover}%`, sub: 'Cobertura' },
          { label: 'Precipitação', value: `${current.precipitation} mm`, sub: 'Última hora' },
        ].map((item) => (
          <Card key={item.label} className="p-3">
            <p className="text-2xs font-medium uppercase tracking-wide text-tertiary">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-primary">{item.value}</p>
            <p className="mt-0.5 text-2xs text-secondary">{item.sub}</p>
          </Card>
        ))}
      </div>

      {/* Hourly chart */}
      <Card>
        <CardHeader
          title="Temperatura & Umidade – Últimas 24h"
          subtitle="Dados horários · Open-Meteo"
          badge={<Badge variant="brand" dot>Ao vivo</Badge>}
        />
        <div className="p-4 pt-2">
          <WeatherChart data={weather.hourly} height={240} showHumidity showPrecipitation />
        </div>
      </Card>

      {/* 7-day forecast */}
      <Card>
        <CardHeader title="Previsão – 7 dias" subtitle="Open-Meteo · Atualização diária" />
        <div className="divide-y divide-surface-border">
          {daily.map((day) => {
            const info = getWeatherInfo(day.weatherCode)
            return (
              <div key={day.date} className="flex items-center gap-4 px-4 py-3">
                <p className="w-24 text-xs font-medium text-secondary">
                  {formatDate(day.date, 'EEE, dd/MM')}
                </p>
                <span className="text-lg" role="img" aria-label={info.description}>{info.icon}</span>
                <p className="flex-1 text-xs text-secondary">{info.description}</p>
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-danger">{day.temperatureMax}°</span>
                  <span className="text-tertiary">/</span>
                  <span className="text-info">{day.temperatureMin}°</span>
                </div>
                {day.precipitationSum > 0 && (
                  <span className="text-2xs text-info">{day.precipitationSum}mm</span>
                )}
                <span className="text-2xs text-tertiary">UV {day.uvIndexMax}</span>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
