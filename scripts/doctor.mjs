import { loadConfig } from '../apps/api/src/config.ts'
import { checkPorts } from './ports.mjs'
import { readFileSync, readdirSync, realpathSync, accessSync, constants, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve, dirname } from 'node:path'
async function check(label, test, hint) {
  try {
    await test()
    console.log('OK', label)
  } catch (e) {
    console.error('GAGAL', label, e.message, hint)
    process.exitCode = 1
  }
}
const [major, minor] = process.versions.node.split('.').map(Number)
const pin = JSON.parse(readFileSync('package.json', 'utf8')).packageManager
await check(
  'Node ' + process.version,
  () => {
    if (!(major >= 24 || (major === 22 && minor >= 12) || (major === 20 && minor >= 19)))
      throw Error('Versi tidak didukung.')
  },
  'Gunakan Node ' + readFileSync('.nvmrc', 'utf8').trim(),
)
await check(
  pin,
  () => {
    if (process.env.npm_config_user_agent?.split(' ')[0] !== pin.replace('@', '/'))
      throw Error('Versi pnpm berbeda.')
  },
  'Gunakan corepack pnpm run doctor.',
)
let env
await check(
  '.env',
  () => {
    accessSync('.env')
    env = loadConfig()
  },
  'Periksa .env.example atau jalankan pnpm init:local.',
)
for (const app of ['web', 'api'])
  await check(
    'Workspace dan subpath shared untuk ' + app,
    () => {
      const req = createRequire(resolve('apps', app, 'package.json'))
      for (const file of readdirSync('packages/shared/src', { recursive: true }).filter(
        (f) => f.endsWith('.ts') && !f.endsWith('.d.ts'),
      )) {
        const spec = '@dailyhub/shared/' + file.slice(0, -3).replaceAll('\\', '/')
        if (realpathSync(req.resolve(spec)) !== realpathSync(resolve('packages/shared/src', file)))
          throw Error(spec)
      }
    },
    'Jalankan pnpm install dari akar.',
  )
if (env) {
  await check('Port web dan API', () => checkPorts(env), '')
  await check(
    'Database',
    async () => {
      if (env.DATABASE_URL.startsWith('file:')) {
        const path = env.DATABASE_URL.slice(5)
        accessSync(dirname(path), constants.W_OK)
        if (!existsSync(path)) {
          console.log('Database baru akan dibuat saat migrasi.')
          return
        }
        accessSync(path, constants.R_OK | constants.W_OK)
      }
      const { connect } = await import('../apps/api/src/db/client.ts')
      const db = connect(env.DATABASE_URL)
      try {
        if (env.DATABASE_URL.startsWith('file:'))
          await db.$queryRaw`SELECT name FROM sqlite_master LIMIT 1`
        else await db.$queryRaw`SELECT 1`
      } catch {
        throw Error('Koneksi database gagal.')
      } finally {
        await db.$disconnect()
      }
    },
    'Periksa DATABASE_URL dan izin akses. Jalankan pnpm generate.',
  )
}
