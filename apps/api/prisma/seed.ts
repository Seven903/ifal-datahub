/**
 * Prisma seed — popula banco com dados iniciais
 * Executa: npx ts-node prisma/seed.ts
 */
import { PrismaClient } from '@prisma/client'
import * as argon2 from 'argon2'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando seed...')

  // ── Data Sources ─────────────────────────────────────────
  const sources = [
    { id: 'open-meteo',  name: 'Open-Meteo',        shortName: 'Clima',      category: 'weather' as const,      apiEndpoint: 'https://api.open-meteo.com/v1',           docsUrl: 'https://open-meteo.com/en/docs',                       icon: 'cloud',          cacheTtlSec: 900   },
    { id: 'openaq',      name: 'OpenAQ',             shortName: 'Ar',         category: 'environment' as const,  apiEndpoint: 'https://api.openaq.org/v3',                docsUrl: 'https://docs.openaq.org',                              icon: 'wind',           cacheTtlSec: 3600  },
    { id: 'ibge-geo',    name: 'IBGE Geo',           shortName: 'Geo',        category: 'urban' as const,        apiEndpoint: 'https://servicodados.ibge.gov.br/api/v1',  docsUrl: 'https://servicodados.ibge.gov.br/api/docs',             icon: 'map',            cacheTtlSec: 86400 },
    { id: 'inmet',       name: 'INMET',              shortName: 'Alertas',    category: 'weather' as const,      apiEndpoint: 'https://apitempo.inmet.gov.br',            docsUrl: 'https://alertas2.inmet.gov.br',                        icon: 'alert-triangle', cacheTtlSec: 1800  },
    { id: 'waze',        name: 'Waze for Cities',    shortName: 'Trânsito',   category: 'traffic' as const,      apiEndpoint: 'https://www.waze.com/row-Tilesv3',         docsUrl: 'https://waze.com/en/business/waze-for-cities',         icon: 'car',            cacheTtlSec: 300   },
    { id: 'nominatim',  name: 'Nominatim (OSM)',    shortName: 'Geocoding',  category: 'urban' as const,        apiEndpoint: 'https://nominatim.openstreetmap.org',      docsUrl: 'https://nominatim.org/release-docs/latest',            icon: 'search',         cacheTtlSec: 86400 },
    { id: 'smtt',        name: 'SMTT Maceió',        shortName: 'Transporte', category: 'transport' as const,    apiEndpoint: 'http://api.smtt.mc.gov.br',                docsUrl: 'http://www.smtt.mc.gov.br',                            icon: 'bus',            cacheTtlSec: 600   },
    { id: 'ana',         name: 'ANA',                shortName: 'Hidrologia', category: 'environment' as const,  apiEndpoint: 'https://telemetriaws1.ana.gov.br',         docsUrl: 'https://www.snirh.gov.br',                             icon: 'droplet',        cacheTtlSec: 3600  },
    { id: 'iqair',       name: 'IQAir (fallback)',   shortName: 'Ar (backup)',category: 'environment' as const,  apiEndpoint: 'https://api.airvisual.com/v2',             docsUrl: 'https://www.iqair.com/us/air-pollution-data-api',      icon: 'wind',           cacheTtlSec: 3600  },
  ]

  for (const source of sources) {
    await prisma.dataSource.upsert({
      where: { id: source.id },
      create: source,
      update: { name: source.name, status: 'unknown' },
    })
  }
  console.log(`  ✓ ${sources.length} fontes de dados inseridas`)

  // ── Admin user ────────────────────────────────────────────
  const adminEmail = 'admin@ifal.edu.br'
  const existing = await prisma.user.findUnique({ where: { email: adminEmail } })

  if (!existing) {
    const passwordHash = await argon2.hash('datahub@2026', { type: argon2.argon2id })
    await prisma.user.create({
      data: {
        email: adminEmail,
        name: 'Admin IFAL DataHub',
        passwordHash,
        role: 'admin',
      },
    })
    console.log(`  ✓ Usuário admin criado: ${adminEmail} / datahub@2026`)
  } else {
    console.log(`  ✓ Usuário admin já existe: ${adminEmail}`)
  }

  console.log('\n✅ Seed concluído!')
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
