/**
 * Data-fetching hooks powered by SWR.
 *
 * In development, all hooks return mock data immediately.
 * When NEXT_PUBLIC_API_URL is set in production, they hit the real API.
 *
 * Refresh intervals are aligned to each source's natural update cadence:
 *   - Weather current:    15 min
 *   - Weather hourly:     30 min
 *   - Air quality:        60 min
 *   - Traffic incidents:   5 min
 *   - Alerts:              5 min
 *   - Data sources:       30 sec
 */

import useSWR, { type SWRConfiguration } from 'swr'
import {
  getMockWeather,
  getMockAirQuality,
  getMockKpis,
  MOCK_ALERTS,
  MOCK_INSIGHTS,
  MOCK_DATA_SOURCES,
  MOCK_TRAFFIC_INCIDENTS,
  MOCK_TRANSPORT_LINES,
} from '@/lib/mock/data'
import type {
  WeatherForecast,
  AirQualityReading,
  Alert,
  Insight,
  DataSource,
  TrafficIncident,
  TransportLine,
  KpiMetric,
} from '@/types'

const IS_DEV = process.env.NODE_ENV === 'development' || !process.env['NEXT_PUBLIC_API_URL']

// ─── Generic mock fetcher ──────────────────────────────────────
function createMockFetcher<T>(factory: () => T, delayMs = 300) {
  return async (): Promise<T> => {
    if (IS_DEV) {
      await new Promise((r) => setTimeout(r, delayMs))
      return factory()
    }
    throw new Error('Real fetcher not implemented — set NEXT_PUBLIC_API_URL')
  }
}

// ─── Real API fetcher ──────────────────────────────────────────
async function apiFetcher<T>(endpoint: string): Promise<T> {
  const base = process.env['NEXT_PUBLIC_API_URL'] ?? ''
  const res = await fetch(`${base}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    next: { revalidate: 60 },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body?.message ?? `API error ${res.status}`)
  }
  return res.json() as Promise<T>
}

// ─── Base SWR config ───────────────────────────────────────────
const BASE_CONFIG: SWRConfiguration = {
  revalidateOnFocus: false,
  shouldRetryOnError: true,
  errorRetryCount: 3,
  errorRetryInterval: 5_000,
}

// ─── Hooks ────────────────────────────────────────────────────

export function useWeather() {
  return useSWR<WeatherForecast>(
    'weather/forecast',
    IS_DEV
      ? createMockFetcher(getMockWeather, 400)
      : () => apiFetcher<WeatherForecast>('/api/weather/forecast'),
    { ...BASE_CONFIG, refreshInterval: 15 * 60 * 1_000 },
  )
}

export function useAirQuality() {
  return useSWR<AirQualityReading>(
    'air-quality/current',
    IS_DEV
      ? createMockFetcher(getMockAirQuality, 350)
      : () => apiFetcher<AirQualityReading>('/api/air-quality/current'),
    { ...BASE_CONFIG, refreshInterval: 60 * 60 * 1_000 },
  )
}

export function useAlerts(onlyActive = true) {
  return useSWR<Alert[]>(
    ['alerts', onlyActive],
    IS_DEV
      ? createMockFetcher(
          () => (onlyActive ? MOCK_ALERTS.filter((a) => a.isActive) : MOCK_ALERTS),
          200,
        )
      : () => apiFetcher<Alert[]>(`/api/alerts?active=${onlyActive}`),
    { ...BASE_CONFIG, refreshInterval: 5 * 60 * 1_000 },
  )
}

export function useInsights() {
  return useSWR<Insight[]>(
    'insights',
    IS_DEV
      ? createMockFetcher(() => MOCK_INSIGHTS, 250)
      : () => apiFetcher<Insight[]>('/api/insights'),
    { ...BASE_CONFIG, refreshInterval: 30 * 60 * 1_000 },
  )
}

export function useDataSources() {
  return useSWR<DataSource[]>(
    'data-sources',
    IS_DEV
      ? createMockFetcher(() => MOCK_DATA_SOURCES, 150)
      : () => apiFetcher<DataSource[]>('/api/sources'),
    { ...BASE_CONFIG, refreshInterval: 30_000 },
  )
}

export function useTrafficIncidents() {
  return useSWR<TrafficIncident[]>(
    'traffic/incidents',
    IS_DEV
      ? createMockFetcher(() => MOCK_TRAFFIC_INCIDENTS, 300)
      : () => apiFetcher<TrafficIncident[]>('/api/traffic/incidents'),
    { ...BASE_CONFIG, refreshInterval: 5 * 60 * 1_000 },
  )
}

export function useTransportLines() {
  return useSWR<TransportLine[]>(
    'transport/lines',
    IS_DEV
      ? createMockFetcher(() => MOCK_TRANSPORT_LINES, 250)
      : () => apiFetcher<TransportLine[]>('/api/transport/lines'),
    { ...BASE_CONFIG, refreshInterval: 10 * 60 * 1_000 },
  )
}

export function useKpis() {
  return useSWR<KpiMetric[]>(
    'dashboard/kpis',
    IS_DEV
      ? createMockFetcher(getMockKpis, 100)
      : () => apiFetcher<KpiMetric[]>('/api/dashboard/kpis'),
    { ...BASE_CONFIG, refreshInterval: 15 * 60 * 1_000 },
  )
}
