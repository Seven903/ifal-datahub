import { subHours, subMinutes, addHours, format } from 'date-fns'
import type {
  WeatherForecast,
  WeatherHourly,
  AirQualityReading,
  TrafficIncident,
  TransportLine,
  Alert,
  Insight,
  DataSource,
  KpiMetric,
} from '@/types'

// ─── Weather ───────────────────────────────────────────────

export function generateWeatherHourly(hours = 24): WeatherHourly[] {
  return Array.from({ length: hours }, (_, i) => {
    const time = subHours(new Date(), hours - 1 - i)
    const hour = time.getHours()
    const base = hour >= 6 && hour <= 14 ? 28 + Math.sin((hour - 6) * 0.5) * 5 : 22
    return {
      time: time.toISOString(),
      temperature: parseFloat((base + (Math.random() - 0.5) * 3).toFixed(1)),
      humidity: Math.round(60 + Math.sin(i * 0.3) * 15 + Math.random() * 5),
      precipitation: Math.random() > 0.8 ? parseFloat((Math.random() * 8).toFixed(1)) : 0,
      windSpeed: parseFloat((10 + Math.random() * 25).toFixed(1)),
      weatherCode: [0, 1, 2, 3, 61, 80][Math.floor(Math.random() * (Math.random() > 0.7 ? 6 : 3))] ?? 0,
    }
  })
}

export function getMockWeather(): WeatherForecast {
  return {
    current: {
      temperature: 28.4,
      feelsLike: 31.2,
      humidity: 78,
      windSpeed: 18.5,
      windDirection: 135,
      precipitation: 0,
      weatherCode: 1,
      weatherDescription: 'Predominantemente limpo',
      uvIndex: 7,
      pressure: 1012,
      visibility: 10,
      cloudCover: 15,
      updatedAt: new Date().toISOString(),
    },
    hourly: generateWeatherHourly(24),
    daily: Array.from({ length: 7 }, (_, i) => {
      const date = addHours(new Date(), i * 24)
      return {
        date: format(date, 'yyyy-MM-dd'),
        temperatureMax: parseFloat((28 + Math.random() * 5).toFixed(1)),
        temperatureMin: parseFloat((20 + Math.random() * 4).toFixed(1)),
        precipitationSum: Math.random() > 0.6 ? parseFloat((Math.random() * 30).toFixed(1)) : 0,
        weatherCode: [0, 1, 2, 61, 80][Math.floor(Math.random() * 5)] ?? 0,
        weatherDescription: 'Parcialmente nublado',
        uvIndexMax: Math.round(6 + Math.random() * 5),
      }
    }),
  }
}

// ─── Air Quality ───────────────────────────────────────────

export function getMockAirQuality(): AirQualityReading {
  return {
    aqi: 42,
    category: 'good',
    pm25: 12.4,
    pm10: 24.1,
    o3: 38.2,
    no2: 15.8,
    so2: 4.2,
    co: 0.8,
    location: { lat: -9.665, lng: -35.735, city: 'Maceió', state: 'AL', country: 'BR' },
    stationName: 'Estação Centro – Maceió',
    updatedAt: subMinutes(new Date(), 8).toISOString(),
  }
}

// ─── Traffic ───────────────────────────────────────────────

export const MOCK_TRAFFIC_INCIDENTS: TrafficIncident[] = [
  {
    id: 'ti-001',
    type: 'congestion',
    title: 'Congestionamento – Av. Fernandes Lima',
    description: 'Fluxo intenso no sentido Centro–Tabuleiro. Lentidão de aproximadamente 4,2 km.',
    severity: 'medium',
    location: { lat: -9.648, lng: -35.717, city: 'Maceió', state: 'AL', country: 'BR' },
    affectedRoads: ['Av. Fernandes Lima', 'R. Barão de Atalaia'],
    startTime: subMinutes(new Date(), 31).toISOString(),
    delayMinutes: 18,
    lengthKm: 4.2,
    source: 'Waze for Cities',
  },
  {
    id: 'ti-002',
    type: 'accident',
    title: 'Acidente – BR-101, km 12',
    description: 'Colisão entre dois veículos. Faixa direita interditada.',
    severity: 'high',
    location: { lat: -9.621, lng: -35.765, city: 'Maceió', state: 'AL', country: 'BR' },
    affectedRoads: ['BR-101'],
    startTime: subMinutes(new Date(), 52).toISOString(),
    delayMinutes: 25,
    source: 'PRF',
  },
  {
    id: 'ti-003',
    type: 'construction',
    title: 'Obras – Av. Gustavo Paiva',
    description: 'Pavimentação em andamento. Redução de faixas até 30/06.',
    severity: 'low',
    location: { lat: -9.618, lng: -35.739, city: 'Maceió', state: 'AL', country: 'BR' },
    affectedRoads: ['Av. Gustavo Paiva'],
    startTime: subHours(new Date(), 48).toISOString(),
    estimatedEndTime: '2026-06-30T23:59:00Z',
    source: 'SMTT Maceió',
  },
]

// ─── Transport ─────────────────────────────────────────────

export const MOCK_TRANSPORT_LINES: TransportLine[] = [
  { id: 'l-350', code: '350', name: 'Tabuleiro → Centro', type: 'bus', origin: 'Tabuleiro', destination: 'Centro', status: 'delayed', averageDelayMinutes: 18, color: '#4DA9FF' },
  { id: 'l-195', code: '195', name: 'Benedito Bentes → Pajuçara', type: 'bus', origin: 'Benedito Bentes', destination: 'Pajuçara', status: 'normal', averageDelayMinutes: 0, color: '#00D4AA' },
  { id: 'l-720', code: '720', name: 'Clima Bom → Vergel', type: 'bus', origin: 'Clima Bom', destination: 'Vergel do Lago', status: 'normal', averageDelayMinutes: 3, color: '#00D4AA' },
  { id: 'l-310', code: '310', name: 'Serraria → Shopping', type: 'bus', origin: 'Serraria', destination: 'Shopping Iguatemi', status: 'suspended', averageDelayMinutes: 0, color: '#FF6B6B' },
  { id: 'l-410', code: '410', name: 'Jacintinho → Trapiche', type: 'bus', origin: 'Jacintinho', destination: 'Trapiche da Barra', status: 'normal', averageDelayMinutes: 5, color: '#FFB84D' },
]

// ─── Alerts ────────────────────────────────────────────────

export const MOCK_ALERTS: Alert[] = [
  {
    id: 'al-001',
    type: 'weather-event',
    category: 'weather',
    title: 'Chuva intensa prevista – Zona Norte',
    description: 'INMET emitiu aviso de chuva intensa. Acumulado esperado de 45mm nas próximas 6 horas. Risco de alagamentos em vias de baixo índice.',
    severity: 'critical',
    location: { lat: -9.59, lng: -35.74, city: 'Maceió', state: 'AL', country: 'BR' },
    affectedArea: 'Zona Norte – Benedito Bentes, Antares, Santos Dumont',
    source: 'INMET',
    sourceUrl: 'https://alertas2.inmet.gov.br',
    startTime: subMinutes(new Date(), 23).toISOString(),
    isActive: true,
  },
  {
    id: 'al-002',
    type: 'traffic-congestion',
    category: 'traffic',
    title: 'Congestionamento – Av. Fernandes Lima',
    description: 'Lentidão de 4,2 km no sentido Centro. Atraso médio de 18 minutos.',
    severity: 'medium',
    affectedArea: 'Av. Fernandes Lima',
    source: 'Waze for Cities',
    startTime: subMinutes(new Date(), 31).toISOString(),
    isActive: true,
  },
  {
    id: 'al-003',
    type: 'transport-delay',
    category: 'transport',
    title: 'Atraso – Linha 350 (Tabuleiro → Centro)',
    description: 'Atraso médio de 18 minutos em todas as viagens. Causa: congestionamento na Av. Fernandes Lima.',
    severity: 'low',
    source: 'SMTT Maceió',
    startTime: subMinutes(new Date(), 72).toISOString(),
    isActive: true,
  },
  {
    id: 'al-004',
    type: 'weather-event',
    category: 'weather',
    title: 'Vento forte – Ponta da Terra',
    description: 'Rajadas de até 62 km/h registradas na orla. Marinha do Brasil recomenda atenção para embarcações.',
    severity: 'medium',
    affectedArea: 'Ponta da Terra, Pajuçara, Jatiúca',
    source: 'Open-Meteo',
    startTime: subHours(new Date(), 2).toISOString(),
    isActive: true,
  },
  {
    id: 'al-005',
    type: 'power-outage',
    category: 'urban',
    title: 'Corte de energia – Benedito Bentes',
    description: 'Interrupção programada para manutenção. Previsão de retorno às 17h.',
    severity: 'info',
    affectedArea: 'Benedito Bentes – Setor B',
    source: 'Equatorial Alagoas',
    startTime: subHours(new Date(), 3).toISOString(),
    endTime: addHours(new Date(), 1).toISOString(),
    isActive: true,
  },
  {
    id: 'al-006',
    type: 'flood-risk',
    category: 'environment',
    title: 'Risco de alagamento – Baixada do Mundaú',
    description: 'Nível da Lagoa Mundaú acima do normal. Atenção para áreas historicamente alagáveis.',
    severity: 'high',
    affectedArea: 'Baixada do Mundaú',
    source: 'ANA',
    startTime: subHours(new Date(), 1).toISOString(),
    isActive: true,
  },
  {
    id: 'al-007',
    type: 'traffic-accident',
    category: 'traffic',
    title: 'Acidente – BR-101, km 12',
    description: 'Colisão. Faixa direita interditada. Desvio pelo retorno km 11.',
    severity: 'high',
    affectedArea: 'BR-101',
    source: 'PRF',
    startTime: subMinutes(new Date(), 52).toISOString(),
    isActive: true,
  },
]

// ─── Insights ──────────────────────────────────────────────

export const MOCK_INSIGHTS: Insight[] = [
  {
    id: 'ins-001',
    type: 'correlation',
    title: 'Correlação chuva × congestionamento',
    description: 'Análise histórica indica que precipitação acima de 20mm aumenta o tempo médio de congestionamento na Av. Fernandes Lima em 340%. Com chuva intensa prevista, espera-se agravamento do trânsito nas próximas 4h.',
    severity: 'high',
    relatedEntities: ['al-001', 'al-002'],
    generatedAt: new Date().toISOString(),
    confidence: 0.87,
  },
  {
    id: 'ins-002',
    type: 'anomaly',
    title: 'Anomalia: IQA abaixo da média histórica',
    description: 'O IQA de hoje (42) está 18% abaixo da média histórica de maio (51). Possível influência dos ventos do sul carregando ar marinho mais limpo.',
    severity: 'info',
    relatedEntities: [],
    generatedAt: subMinutes(new Date(), 15).toISOString(),
    confidence: 0.72,
  },
  {
    id: 'ins-003',
    type: 'trend',
    title: 'Tendência de aumento de temperatura',
    description: 'Temperatura média diária subindo 0,3°C/semana nas últimas 4 semanas. Padrão consistente com previsão climática para Alagoas neste período.',
    severity: 'info',
    relatedEntities: [],
    generatedAt: subHours(new Date(), 6).toISOString(),
    confidence: 0.91,
  },
]

// ─── Data Sources ──────────────────────────────────────────

export const MOCK_DATA_SOURCES: DataSource[] = [
  {
    id: 'open-meteo',
    name: 'Open-Meteo',
    shortName: 'Clima',
    category: 'weather',
    status: 'online',
    latencyMs: 42,
    lastSuccessAt: subMinutes(new Date(), 2).toISOString(),
    cacheTtlSeconds: 900,
    icon: 'cloud',
    docsUrl: 'https://open-meteo.com/en/docs',
    apiEndpoint: 'https://api.open-meteo.com/v1/forecast',
    rateLimit: { requestsPerHour: 10000, remaining: 9847 },
  },
  {
    id: 'openaq',
    name: 'OpenAQ',
    shortName: 'Ar',
    category: 'environment',
    status: 'online',
    latencyMs: 88,
    lastSuccessAt: subMinutes(new Date(), 8).toISOString(),
    cacheTtlSeconds: 3600,
    icon: 'wind',
    docsUrl: 'https://docs.openaq.org',
    apiEndpoint: 'https://api.openaq.org/v3/locations',
    rateLimit: { requestsPerHour: 100, remaining: 93 },
  },
  {
    id: 'ibge-geo',
    name: 'IBGE Geo',
    shortName: 'Geo',
    category: 'urban',
    status: 'online',
    latencyMs: 124,
    lastSuccessAt: subMinutes(new Date(), 60).toISOString(),
    cacheTtlSeconds: 86400,
    icon: 'map',
    docsUrl: 'https://servicodados.ibge.gov.br/api/docs',
    apiEndpoint: 'https://servicodados.ibge.gov.br/api/v1',
  },
  {
    id: 'inmet',
    name: 'INMET',
    shortName: 'Alertas',
    category: 'weather',
    status: 'degraded',
    latencyMs: 1200,
    lastSuccessAt: subMinutes(new Date(), 18).toISOString(),
    lastErrorAt: subMinutes(new Date(), 3).toISOString(),
    lastError: 'Gateway timeout após 10s',
    cacheTtlSeconds: 1800,
    icon: 'alert-triangle',
    docsUrl: 'https://alertas2.inmet.gov.br',
    apiEndpoint: 'https://apitempo.inmet.gov.br',
  },
  {
    id: 'waze',
    name: 'Waze for Cities',
    shortName: 'Trânsito',
    category: 'traffic',
    status: 'online',
    latencyMs: 67,
    lastSuccessAt: subMinutes(new Date(), 1).toISOString(),
    cacheTtlSeconds: 300,
    icon: 'car',
    docsUrl: 'https://www.waze.com/en/business/waze-for-cities',
    apiEndpoint: 'https://www.waze.com/row-Tilesv3/tiles',
  },
  {
    id: 'nominatim',
    name: 'Nominatim (OSM)',
    shortName: 'Geocoding',
    category: 'urban',
    status: 'online',
    latencyMs: 215,
    lastSuccessAt: subMinutes(new Date(), 5).toISOString(),
    cacheTtlSeconds: 86400,
    icon: 'search',
    docsUrl: 'https://nominatim.org/release-docs/latest/api/Overview',
    apiEndpoint: 'https://nominatim.openstreetmap.org',
  },
  {
    id: 'smtt',
    name: 'SMTT Maceió',
    shortName: 'Transporte',
    category: 'transport',
    status: 'online',
    latencyMs: 342,
    lastSuccessAt: subMinutes(new Date(), 4).toISOString(),
    cacheTtlSeconds: 600,
    icon: 'bus',
    docsUrl: 'http://www.smtt.mc.gov.br',
    apiEndpoint: 'http://api.smtt.mc.gov.br',
  },
  {
    id: 'ana',
    name: 'ANA – Ag. Nacional de Águas',
    shortName: 'Hidrologia',
    category: 'environment',
    status: 'online',
    latencyMs: 580,
    lastSuccessAt: subMinutes(new Date(), 20).toISOString(),
    cacheTtlSeconds: 3600,
    icon: 'droplet',
    docsUrl: 'https://www.snirh.gov.br',
    apiEndpoint: 'https://telemetriaws1.ana.gov.br',
  },
  {
    id: 'iqair',
    name: 'IQAir (fallback)',
    shortName: 'Ar (backup)',
    category: 'environment',
    status: 'offline',
    lastErrorAt: subHours(new Date(), 2).toISOString(),
    lastError: 'Cota mensal gratuita atingida',
    cacheTtlSeconds: 3600,
    icon: 'wind',
    docsUrl: 'https://www.iqair.com/us/air-pollution-data-api',
    apiEndpoint: 'https://api.airvisual.com/v2',
    rateLimit: { requestsPerHour: 0, remaining: 0 },
  },
]

// ─── KPI Metrics ───────────────────────────────────────────

export function getMockKpis(): KpiMetric[] {
  return [
    {
      id: 'temperature',
      label: 'Temperatura',
      value: '28.4°C',
      delta: { value: '+2.1°', direction: 'up', label: 'vs ontem' },
      icon: 'sun',
    },
    {
      id: 'aqi',
      label: 'Qualidade do Ar (IQA)',
      value: 42,
      delta: { value: '-9', direction: 'up', label: 'melhor que ontem' },
      severity: 'info',
      icon: 'wind',
    },
    {
      id: 'alerts',
      label: 'Alertas Ativos',
      value: 7,
      delta: { value: '+3', direction: 'down', label: 'últimas 24h' },
      severity: 'critical',
      icon: 'alert-triangle',
    },
    {
      id: 'sources',
      label: 'Fontes Online',
      value: '8/9',
      delta: { value: 'INMET', direction: 'neutral', label: 'com latência' },
      severity: 'medium',
      icon: 'plug',
    },
  ]
}
