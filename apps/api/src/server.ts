import { LedgerRepo } from './repositories/ledger'
import { Ledger } from './services/ledger'
import { ledgerRoutes } from './routes/ledger'
import { ledgerController } from './controllers/ledger'
import Fastify from 'fastify'
import helmet from '@fastify/helmet'
import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import cookies from '@fastify/cookie'
import { serializerCompiler, validatorCompiler, jsonSchemaTransform } from 'fastify-type-provider-zod'
import swagger from '@fastify/swagger'
import docs from '@fastify/swagger-ui'
import { ZodError } from 'zod'
import { ok } from '@dailyhub/shared/contracts'
import { AuthRepo } from './repositories/auth'
import { Auth } from './services/auth'
import { authController } from './controllers/auth'
import { authRoutes } from './routes/auth'
import type { Config } from './config'
import type { Database } from './db/client'
import { AppError } from './errors'
export async function createApp(env: Config, db: Database) {
  const app = Fastify({
    bodyLimit: 1024 * 1024,
    trustProxy: env.TRUST_PROXY ? (_: string, index: number) => index === 0 : false,
    logController: new Fastify.LogController({ disableRequestLogging: true }),
    logger: {
      level: env.LOG_LEVEL,
      redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
    },
  })
  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  await app.register(helmet)
  await app.register(cookies)
  await app.register(cors, {
    origin: env.ORIGIN,
    credentials: true,
    methods: ['POST', 'GET', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-DailyHub', 'X-Ledger-User'],
  })
  await app.register(rateLimit, { global: true, max: 240, timeWindow: '1 minute' })
  if (env.NODE_ENV !== 'production') {
    await app.register(swagger, {
      openapi: { info: { title: 'DailyHub', version: '2.1.0' } },
      transform: jsonSchemaTransform,
    })
    await app.register(docs, { routePrefix: '/docs' })
  }
  app.addHook('onRequest', async (req, reply) => {
    reply.header('Cache-Control', 'no-store')
    if (req.headers.origin && req.headers.origin !== env.ORIGIN)
      throw new AppError(403, 'ORIGIN', 'Origin tidak diizinkan.')
    if (!['GET', 'OPTIONS', 'HEAD'].includes(req.method) && req.headers['x-dailyhub'] !== '1')
      throw new AppError(403, 'CSRF', 'Header permintaan tidak sesuai.')
  })
  app.addHook('onResponse', async (req, res) => {
    app.log.info(
      {
        path: req.routeOptions.url,
        status: res.statusCode,
        ms: Math.round(res.elapsedTime),
        requestId: req.id,
      },
      'HTTP',
    )
  })
  app.setErrorHandler((e, req, res) => {
    if (e instanceof AppError)
      return res.code(e.statusCode).send({ error: { code: e.code, message: e.message } })
    const issue = e as {
      validation?: { instancePath?: string; message?: string }[]
      statusCode?: number
    }
    const status = e instanceof ZodError || issue.validation ? 400 : (issue.statusCode ?? 500)
    const detail =
      e instanceof ZodError
        ? e.issues.map((i) => `${i.path.join('.') || 'data'}: ${i.message}`).join('; ')
        : Array.isArray(issue.validation)
          ? issue.validation
              .map(
                (v) =>
                  `${v.instancePath?.replace(/^\//, '').replaceAll('/', '.') || 'data'}: ${v.message ?? 'tidak valid'}`,
              )
              .join('; ')
          : ''
    if (status === 400 && env.NODE_ENV !== 'production')
      app.log.warn(
        { requestId: req.id, validation: detail || (e instanceof Error ? e.message : String(e)) },
        'Validasi gagal',
      )
    if (status >= 500)
      app.log.error({ requestId: req.id, kind: e instanceof Error ? e.name : 'Error' }, 'Operasi gagal')
    return res.code(status).send({
      error: {
        code: 'HTTP_' + status,
        message:
          status === 429
            ? 'Terlalu banyak percobaan. Coba lagi nanti.'
            : status === 413
              ? 'Berkas melebihi batas.'
              : status === 400
                ? env.NODE_ENV !== 'production' && detail
                  ? `Periksa kolom dan format data (${detail}).`
                  : 'Periksa kolom dan format data.'
                : 'Permintaan gagal diproses.',
      },
    })
  })
  app.setNotFoundHandler((_, reply) =>
    reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Rute tidak ditemukan.' } }),
  )
  app.get('/health', { schema: { response: { 200: ok } } }, async () => ({ ok: true }))
  app.get('/ready', { schema: { response: { 200: ok } } }, async () => {
    await db.$queryRaw`SELECT 1 FROM "Migration" LIMIT 1`
    return { ok: true }
  })
  const auth = new Auth(new AuthRepo(db), env)
  authRoutes(app, authController(auth, env.NODE_ENV === 'production'))
  const repo = new LedgerRepo(db, !env.DATABASE_URL.startsWith('file:'))
  const ledger = new Ledger(repo)
  ledgerRoutes(app, ledgerController(ledger, auth))
  const cleaner = setInterval(
    () => repo.clean().catch(() => app.log.error('Pembersihan gagal')),
    3600000,
  )
  cleaner.unref()
  app.addHook('onClose', async () => {
    clearInterval(cleaner)
    await db.$disconnect()
  })
  return app
}
