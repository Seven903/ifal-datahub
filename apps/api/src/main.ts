import { NestFactory } from '@nestjs/core'
import {
  FastifyAdapter,
  NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { ValidationPipe, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module'
import { GlobalExceptionFilter } from './common/filters/global-exception.filter'
import { LoggingInterceptor } from './common/interceptors/logging.interceptor'
import { TransformInterceptor } from './common/interceptors/transform.interceptor'
import { MetricsInterceptor } from './common/interceptors/metrics.interceptor'
import { MetricsService } from './modules/metrics/metrics.service'

async function bootstrap() {
  const logger = new Logger('Bootstrap')

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter({ logger: false }),
    { bufferLogs: true },
  )

  const config = app.get(ConfigService)
  const port = config.get<number>('PORT', 4000)
  const isProd = config.get<string>('NODE_ENV') === 'production'

  // ── Fastify plugins via raw instance ─────────────────────
  // Registering via the raw Fastify instance avoids peer-dep
  // version conflicts between @fastify/* and @nestjs/platform-fastify.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fastifyInstance = app.getHttpAdapter().getInstance() as any

  // Helmet — security headers
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  await fastifyInstance.register(require('@fastify/helmet'), {
    contentSecurityPolicy: isProd,
    crossOriginEmbedderPolicy: false,
  })

  // Compress — gzip/deflate responses
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  await fastifyInstance.register(require('@fastify/compress'), {
    encodings: ['gzip', 'deflate'],
  })

  // ── CORS ──────────────────────────────────────────────────
  app.enableCors({
    origin: isProd
      ? [/\.ifal\.edu\.br$/, /localhost/]
      : '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })

  // ── Global prefix ──────────────────────────────────────────
  app.setGlobalPrefix('api', { exclude: ['health'] })

  // ── Validation pipe ────────────────────────────────────────
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  )

  // ── Global filters & interceptors ──────────────────────────
  app.useGlobalFilters(new GlobalExceptionFilter())
  const metricsService = app.get(MetricsService)
  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new MetricsInterceptor(metricsService),
    new TransformInterceptor(),
  )

  // ── Swagger / OpenAPI (dev only) ───────────────────────────
  if (!isProd) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('IFAL DataHub API')
      .setDescription(
        'API REST do IFAL DataHub — coleta e visualização de dados públicos em tempo real.\n\n' +
        '**Autenticação:** Bearer JWT. Faça login em `/api/auth/login` para obter o token.',
      )
      .setVersion('1.0.0')
      .addBearerAuth()
      .addTag('Auth', 'Autenticação e autorização')
      .addTag('Clima', 'Dados meteorológicos (Open-Meteo)')
      .addTag('Qualidade do Ar', 'IQA e poluentes (OpenAQ)')
      .addTag('Trânsito', 'Incidentes e congestionamentos (Waze)')
      .addTag('Transporte Público', 'Linhas e status (SMTT)')
      .addTag('Alertas', 'Alertas automáticos (INMET + outros)')
      .addTag('Insights', 'Análises e correlações automáticas')
      .addTag('Usuários', 'Gerenciamento de usuários')
      .addTag('Fontes de Dados', 'Status e monitoramento das APIs externas')
      .addTag('Sistema', 'Health check e status')
      .build()

    const document = SwaggerModule.createDocument(app, swaggerConfig)
    SwaggerModule.setup('api/docs', app, document, {
      swaggerOptions: { persistAuthorization: true },
    })
    logger.log(`Swagger UI → http://localhost:${port}/api/docs`)
  }

  await app.listen(port, '0.0.0.0')
  logger.log(`IFAL DataHub API → http://0.0.0.0:${port}`)
  logger.log(`Environment: ${config.get<string>('NODE_ENV')}`)
}

bootstrap().catch((err) => {
  new Logger('Bootstrap').error('Fatal startup error', err)
  process.exit(1)
})
