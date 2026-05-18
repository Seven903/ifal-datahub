/**
 * Domain enums — defined locally to avoid depending on `prisma generate` at build time.
 * These mirror the Prisma schema enums exactly. After `prisma generate` runs at runtime,
 * Prisma operations use the generated client; these enums are used for TypeScript types.
 */

export const UserRole = {
  admin: 'admin',
  analyst: 'analyst',
  viewer: 'viewer',
} as const
export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export const SeverityLevel = {
  critical: 'critical',
  high: 'high',
  medium: 'medium',
  low: 'low',
  info: 'info',
} as const
export type SeverityLevel = (typeof SeverityLevel)[keyof typeof SeverityLevel]

export const DataSourceStatus = {
  online: 'online',
  degraded: 'degraded',
  offline: 'offline',
  unknown: 'unknown',
} as const
export type DataSourceStatus = (typeof DataSourceStatus)[keyof typeof DataSourceStatus]

export const AlertCategory = {
  weather: 'weather',
  traffic: 'traffic',
  transport: 'transport',
  urban: 'urban',
  environment: 'environment',
  system: 'system',
} as const
export type AlertCategory = (typeof AlertCategory)[keyof typeof AlertCategory]

export const AlertType = {
  weather_event: 'weather_event',
  air_quality: 'air_quality',
  traffic_congestion: 'traffic_congestion',
  traffic_accident: 'traffic_accident',
  transport_delay: 'transport_delay',
  power_outage: 'power_outage',
  flood_risk: 'flood_risk',
  system: 'system',
} as const
export type AlertType = (typeof AlertType)[keyof typeof AlertType]

export const TransportStatus = {
  normal: 'normal',
  delayed: 'delayed',
  suspended: 'suspended',
  modified: 'modified',
} as const
export type TransportStatus = (typeof TransportStatus)[keyof typeof TransportStatus]

export const InsightType = {
  correlation: 'correlation',
  anomaly: 'anomaly',
  trend: 'trend',
  prediction: 'prediction',
  comparison: 'comparison',
  ranking: 'ranking',
} as const
export type InsightType = (typeof InsightType)[keyof typeof InsightType]

export const TrafficLevel = {
  free: 'free',
  slow: 'slow',
  heavy: 'heavy',
  blocked: 'blocked',
} as const
export type TrafficLevel = (typeof TrafficLevel)[keyof typeof TrafficLevel]
