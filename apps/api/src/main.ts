import { createApp } from './server'
import { loadConfig } from './config'
import { connect } from './db/client'
const env = loadConfig()
const app = await createApp(env, connect(env.DATABASE_URL))
if (process.send) process.once('disconnect', () => void app.close())
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, async () => {
    await app.close()
  })
await app.listen({ host: env.HOST, port: env.API_PORT })
process.send?.('ready')
