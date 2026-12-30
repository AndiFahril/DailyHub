import type { IncomingMessage, ServerResponse } from 'node:http'
import { createApp } from './server'
import { loadConfig } from './config'
import { connect } from './db/client'
import { migrate } from './db/migrations'

type ReadyApp = Awaited<ReturnType<typeof createApp>>

let pending: Promise<ReadyApp> | undefined

async function boot(): Promise<ReadyApp> {
  const env = loadConfig()
  const db = connect(env.DATABASE_URL)
  await migrate(db, !env.DATABASE_URL.startsWith('file:'))
  const app = await createApp(env, db)
  await app.ready()
  return app
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  pending ??= boot().catch((err) => {
    pending = undefined
    throw err
  })
  const app = await pending
  app.server.emit('request', req, res)
}
