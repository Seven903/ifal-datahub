// ─── Domain Types ──────────────────────────────────────────

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info'
export type DataSourceStatus = 'online' | 'degraded' | 'offline' | 'unknown'

// ─── Weather ───────────────────────────────────────────────

export interface WeatherCurrent {
  temperature: number
  feelsLike: number
  humidity: number
  windSpeed: number
  windDirection: number
  precipitation: number
  weatherCode: number
  weatherDescription: string
  uvIndex: number
  pressure: number
  visibility: number
  cloudCover: number
  updatedAt: string
}

export interface WeatherHourly {
  time: string
  temperature: number
  humidity: number
  precipitation: number
  windSpeed: number
  weatherCode: number
}

export interface WeatherForecast {
  current: WeatherCurrent
  hourly: WeatherHourly[]
  daily: WeatherDaily[]
}

export interface WeatherDaily {
  date: string
  temperatureMax: number
  temperatureMin: number
  precipitationSum: number
  weatherCode: number
  weatherDescription: string
  uvIndexMax: number
}

// ─── Air Quality ───────────────────────────────────────────

export interface AirQualityReading {
  aqi: number
  category: 'good' | 'moderate' | 'unhealthy-sensitive' | 'unhealthy' | 'very-unhealthy' | 'hazardous'
  pm25: number
  pm10: number
  o3: number
  no2: number
  so2: number
  co: number
  location: GeoLocation
  stationName: string
  updatedAt: string
}

export interface GeoLocation {
  lat: number
  lng: number
  city: string
  state: string
  country: string
}

// ─── Traffic ───────────────────────────────────────────────

export type TrafficLevel = 'free' | 'slow' | 'heavy' | 'blocked'

export interface TrafficIncident {
  id: string
  type: 'congestion' | 'accident' | 'construction' | 'event' | 'closure'
  title: string
  description: string
  severity: Severity
  location: GeoLocation
  affectedRoads: string[]
  startTime: string
  estimatedEndTime?: string
  delayMinutes?: number
  lengthKm?: number
  source: string
}

export interface TrafficSegment {
  id: string
  road: string
  level: TrafficLevel
  speedKmh: number
  freeFlowSpeed: number
  delayMinutes: number
  coordinates: [number, number][]
}

// ─── Public Transport ──────────────────────────────────────

export interface TransportLine {
  id: string
  code: string
  name: string
  type: 'bus' | 'metro' | 'brt' | 'ferry'
  origin: string
  destination: string
  status: 'normal' | 'delayed' | 'suspended' | 'modified'
  averageDelayMinutes: number
  color: string
}

export interface TransportAlert {
  id: string
  lineId: string
  lineName: string
  message: string
  severity: Severity
  startTime: string
  endTime?: string
}

// ─── Alerts ────────────────────────────────────────────────

export interface Alert {
  id: string
  type: AlertType
  category: AlertCategory
  title: string
  description: string
  severity: Severity
  location?: GeoLocation
  affectedArea?: string
  source: string
  sourceUrl?: string
  startTime: string
  endTime?: string
  isActive: boolean
  metadata?: Record<string, unknown>
}

export type AlertType =
  | 'weather-event'
  | 'air-quality'
  | 'traffic-congestion'
  | 'traffic-accident'
  | 'transport-delay'
  | 'power-outage'
  | 'flood-risk'
  | 'system'

export type AlertCategory = 'weather' | 'traffic' | 'transport' | 'urban' | 'environment' | 'system'

// ─── Insights ──────────────────────────────────────────────

export interface Insight {
  id: string
  type: InsightType
  title: string
  description: string
  severity: Severity
  relatedEntities: string[]
  generatedAt: string
  confidence: number
  metadata?: Record<string, unknown>
}

export type InsightType =
  | 'correlation'
  | 'anomaly'
  | 'trend'
  | 'prediction'
  | 'comparison'
  | 'ranking'

// ─── Data Sources ──────────────────────────────────────────

export interface DataSource {
  id: string
  name: string
  shortName: string
  category: AlertCategory
  status: DataSourceStatus
  latencyMs?: number
  lastSuccessAt?: string
  lastErrorAt?: string
  lastError?: string
  cacheTtlSeconds: number
  icon: string
  docsUrl: string
  apiEndpoint: string
  rateLimit?: { requestsPerHour: number; remaining: number }
}

// ─── Dashboard ─────────────────────────────────────────────

export interface KpiMetric {
  id: string
  label: string
  value: string | number
  unit?: string
  delta?: { value: string; direction: 'up' | 'down' | 'neutral'; label: string }
  severity?: Severity
  icon: string
}

// ─── API Response Envelope ─────────────────────────────────

export interface ApiResponse<T> {
  data: T
  meta: {
    source: string
    cachedAt: string
    nextRefreshAt: string
    requestId: string
  }
}

export interface ApiError {
  code: string
  message: string
  details?: Record<string, unknown>
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

// ─── Filter / Query ────────────────────────────────────────

export interface DateRange {
  from: Date
  to: Date
}

export interface AlertFilters {
  categories?: AlertCategory[]
  severities?: Severity[]
  isActive?: boolean
  dateRange?: DateRange
  search?: string
}
