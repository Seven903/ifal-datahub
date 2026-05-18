import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  DEFAULT_LAT: z.coerce.number().default(-9.6659),
  DEFAULT_LNG: z.coerce.number().default(-35.7350),
  OPEN_METEO_BASE_URL: z.string().default('https://api.open-meteo.com/v1'),
  OPENAQ_BASE_URL: z.string().default('https://api.openaq.org/v3'),
  OPENAQ_API_KEY: z.string().optional(),
  INMET_BASE_URL: z.string().default('https://apitempo.inmet.gov.br'),
  IBGE_BASE_URL: z.string().default('https://servicodados.ibge.gov.br/api/v1'),
  NOMINATIM_BASE_URL: z.string().default('https://nominatim.openstreetmap.org'),
  NOMINATIM_USER_AGENT: z.string().default('ifal-datahub/1.0 (admin@ifal.edu.br)'),
  ANA_BASE_URL: z.string().default('https://telemetriaws1.ana.gov.br'),
  WAZE_API_KEY: z.string().optional(),
  IQAIR_API_KEY: z.string().optional(),
  THROTTLE_TTL_SEC: z.coerce.number().default(60),
  THROTTLE_LIMIT: z.coerce.number().default(120),
  // Phase 3 — Push notifications
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_CONTACT: z.string().default('mailto:admin@ifal.edu.br'),
})

export type AppConfig = z.infer<typeof envSchema>

export function validateConfig(config: Record<string, unknown>): AppConfig {
  const result = envSchema.safeParse(config)
  if (!result.success) {
    const errors = result.error.flatten().fieldErrors
    throw new Error(`Invalid environment variables:\n${JSON.stringify(errors, null, 2)}`)
  }
  return result.data
}
