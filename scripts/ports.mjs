import { createServer } from 'node:net'
import { createHash } from 'node:crypto'
import { tmpdir, userInfo } from 'node:os'
import { join } from 'node:path'
const key = createHash('sha256')
  .update(process.cwd() + userInfo().username)
  .digest('hex')
  .slice(0, 24)
export const pipe =
  process.platform === 'win32'
    ? '\\\\.\\pipe\\dailyhub-' + key
    : join(tmpdir(), 'dailyhub-' + key + '.sock')
export const advice =
  'Jalankan pnpm dev:stop untuk server folder ini, atau ubah WEB_PORT dan API_PORT di .env lalu ulangi pnpm dev.'
export async function checkPorts(env) {
  const errors = []
  for (const [label, port, host] of [
    ['WEB_PORT', env.WEB_PORT, 'localhost'],
    ['API_PORT', env.API_PORT, env.HOST],
  ]) {
    await new Promise((resolve) => {
      const probe = createServer()
      probe.once('error', (e) => {
        errors.push(
          label +
            ' ' +
            port +
            (e.code === 'EADDRINUSE' ? ' sudah dipakai' : ' tidak tersedia (' + e.code + ')'),
        )
        resolve()
      })
      probe.listen({ host, port, exclusive: true }, () => probe.close(resolve))
    })
  }
  if (errors.length) throw Error(errors.join('\n') + '\n' + advice)
}
