import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
const schema = readFileSync('prisma/schema.prisma', 'utf8')
mkdirSync('src/generated', { recursive: true })
for (const provider of ['postgresql', 'sqlite']) {
  const path = provider === 'postgresql' ? 'prisma/schema.prisma' : 'prisma/sqlite.prisma'
  if (provider === 'sqlite') writeFileSync(path, schema.replaceAll('postgresql', 'sqlite'))
  const r = spawnSync(
    process.execPath,
    ['../../node_modules/prisma/build/index.js', 'generate', '--schema', path],
    { env: { ...process.env, PRISMA_GENERATE_SKIP_AUTOINSTALL: 'true' }, stdio: 'inherit' },
  )
  if (r.status !== 0) process.exit(1)
}
