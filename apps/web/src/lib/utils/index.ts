import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import type { Severity, AirQualityReading } from '@/types'

// ─── Class name utility ────────────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ─── Date formatters ───────────────────────────────────────

export function formatDate(date: string | Date, pattern = 'dd/MM/yyyy HH:mm') {
  return format(new Date(date), pattern, { locale: ptBR })
}

export function formatRelative(date: string | Date) {
  return formatDistanceToNow(new Date(date), { locale: ptBR, addSuffix: true })
}

export function formatTime(date: string | Date) {
  return format(new Date(date), 'HH:mm', { locale: ptBR })
}

// ─── Number formatters ─────────────────────────────────────

export function formatNumber(value: number, decimals = 0) {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatLatency(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

// ─── Severity utilities ────────────────────────────────────

export const SEVERITY_CONFIG = {
  critical: { label: 'Crítico', color: '#FF6B6B', bgClass: 'badge-critical', textClass: 'text-danger' },
  high: { label: 'Alto', color: '#FF8C42', bgClass: 'bg-orange-500/10', textClass: 'text-orange-400' },
  medium: { label: 'Médio', color: '#FFB84D', bgClass: 'badge-warning', textClass: 'text-warning' },
  low: { label: 'Baixo', color: '#4DA9FF', bgClass: 'badge-info', textClass: 'text-info' },
  info: { label: 'Info', color: '#8A8880', bgClass: 'bg-surface-panel', textClass: 'text-secondary' },
} as const satisfies Record<Severity, { label: string; color: string; bgClass: string; textClass: string }>

export function getSeverityConfig(severity: Severity) {
  return SEVERITY_CONFIG[severity]
}

// ─── AQI utilities ─────────────────────────────────────────

export const AQI_CATEGORIES = {
  good: { label: 'Muito Bom', range: [0, 50], color: '#00D4AA' },
  moderate: { label: 'Moderado', range: [51, 100], color: '#FFB84D' },
  'unhealthy-sensitive': { label: 'Insalubre (sensíveis)', range: [101, 150], color: '#FF8C42' },
  unhealthy: { label: 'Insalubre', range: [151, 200], color: '#FF6B6B' },
  'very-unhealthy': { label: 'Muito Insalubre', range: [201, 300], color: '#B56BFF' },
  hazardous: { label: 'Perigoso', range: [301, 500], color: '#A02020' },
} as const

export function getAqiCategory(aqi: number): AirQualityReading['category'] {
  if (aqi <= 50) return 'good'
  if (aqi <= 100) return 'moderate'
  if (aqi <= 150) return 'unhealthy-sensitive'
  if (aqi <= 200) return 'unhealthy'
  if (aqi <= 300) return 'very-unhealthy'
  return 'hazardous'
}

export function getAqiColor(category: AirQualityReading['category']): string {
  return AQI_CATEGORIES[category].color
}

// ─── Weather code mapping (WMO) ────────────────────────────

export const WEATHER_CODES: Record<number, { description: string; icon: string }> = {
  0: { description: 'Céu limpo', icon: '☀️' },
  1: { description: 'Predominantemente limpo', icon: '🌤️' },
  2: { description: 'Parcialmente nublado', icon: '⛅' },
  3: { description: 'Encoberto', icon: '☁️' },
  45: { description: 'Neblina', icon: '🌫️' },
  48: { description: 'Neblina com geada', icon: '🌫️' },
  51: { description: 'Garoa leve', icon: '🌦️' },
  53: { description: 'Garoa moderada', icon: '🌦️' },
  55: { description: 'Garoa intensa', icon: '🌧️' },
  61: { description: 'Chuva leve', icon: '🌧️' },
  63: { description: 'Chuva moderada', icon: '🌧️' },
  65: { description: 'Chuva forte', icon: '⛈️' },
  71: { description: 'Neve leve', icon: '🌨️' },
  80: { description: 'Pancadas de chuva leves', icon: '🌦️' },
  81: { description: 'Pancadas de chuva moderadas', icon: '🌧️' },
  82: { description: 'Pancadas de chuva fortes', icon: '⛈️' },
  95: { description: 'Tempestade', icon: '⛈️' },
  96: { description: 'Tempestade com granizo', icon: '⛈️' },
  99: { description: 'Tempestade com granizo forte', icon: '⛈️' },
}

export function getWeatherInfo(code: number) {
  return WEATHER_CODES[code] ?? { description: 'Desconhecido', icon: '❓' }
}

// ─── Traffic level utilities ───────────────────────────────

export const TRAFFIC_LEVEL_CONFIG = {
  free: { label: 'Livre', color: '#00D4AA' },
  slow: { label: 'Lento', color: '#FFB84D' },
  heavy: { label: 'Congestionado', color: '#FF8C42' },
  blocked: { label: 'Bloqueado', color: '#FF6B6B' },
} as const

// ─── Misc ──────────────────────────────────────────────────

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str
  return `${str.slice(0, maxLength - 3)}...`
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 11)
}
