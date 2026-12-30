import type { IncomingMessage, ServerResponse } from 'node:http'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient as Postgres } from './generated/postgresql/client'
import { createApp } from './server'
import { loadConfig } from './config'
import { migrate } from './db/migrations'

type ReadyApp = Awaited<ReturnType<typeof createApp>>

let pending: Promise<ReadyApp> | undefined

function normalizePgUrl(url: string) {
  try {
    const parsed = new URL(url)
    parsed.searchParams.delete('channel_binding')
    return parsed.toString()
  } catch {
    return url
  }
}

async function boot(): Promise<ReadyApp> {
  const env = loadConfig()
  const db = new Postgres({
    adapter: new PrismaPg({ connectionString: normalizePgUrl(env.DATABASE_URL), max: 3 }),
  })
  await migrate(db, true)
  const app = await createApp(env, db)
  await app.ready()
  return app
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    pending ??= boot().catch((err) => {
      pending = undefined
      throw err
    })
    const app = await pending
    app.server.emit('request', req, res)
  } catch (err) {
    console.error('[dailyhub-vercel] boot/request failed:', err)
    if (!res.headersSent) {
      res.statusCode = 500
      res.setHeader('content-type', 'application/json')
      res.end(
        JSON.stringify({
          error: {
            code: 'VERCEL_BOOT_ERROR',
            message: err instanceof Error ? err.message : 'Internal server error',
          },
        }),
      )
    }
  }
}
