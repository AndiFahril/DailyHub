import { createServer } from 'vite'
import { fork, spawnSync } from 'node:child_process'
import { createServer as control, createConnection } from 'node:net'
import { once } from 'node:events'
import { unlinkSync } from 'node:fs'
import { loadConfig } from '../apps/api/src/config.ts'
import { checkPorts, pipe, advice } from './ports.mjs'
let web,
  api,
  closing,
  restarting = false
const listener = control((socket) => {
  socket.on('error', () => {})
  socket.setTimeout(2000, () => socket.destroy())
  socket.once('data', (data) => {
    if (data.toString() !== 'stop\n') return socket.destroy()
    socket.setTimeout(0)
    void stop().then(() => socket.end('Web dan API DailyHub dihentikan.'))
  })
})
async function endApi() {
  const child = api
  api = undefined
  if (!child || child.exitCode !== null || child.signalCode) return
  const finished = once(child, 'exit')
  if (child.connected) child.disconnect()
  const timer = setTimeout(() => child.kill('SIGKILL'), 8000)
  await finished
  clearTimeout(timer)
}
function stop() {
  return (closing ??= Promise.resolve().then(async () => {
    listener.close()
    await Promise.all([web?.close(), endApi()])
  }))
}
function fail(e) {
  if (closing) return
  console.error(
    'DailyHub gagal dimulai atau terhenti:',
    e.message,
    e.message.includes(advice) ? '' : '\n' + advice,
  )
  process.exitCode = 1
  void stop()
}
for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.once(signal, () => void stop())
async function startApi() {
  const child = (api = fork('apps/api/src/main.ts', [], { execArgv: ['--import', 'tsx'] }))
  await new Promise((resolve, reject) => {
    child.once('message', resolve)
    child.on('error', reject)
    child.once('exit', (code, signal) => {
      const error = Error('API berhenti (' + (signal ?? code) + '). Periksa rincian API di atas.')
      reject(error)
      if (child === api && !closing) fail(error)
    })
  })
}
try {
  const env = loadConfig()
  await checkPorts(env)
  if (process.platform !== 'win32') {
    const stale = await new Promise((resolve) => {
      const s = createConnection(pipe, () => {
        s.end()
        resolve(false)
      })
      s.on('error', (e) => resolve(e.code === 'ECONNREFUSED'))
    })
    if (stale) unlinkSync(pipe)
  }
  listener.listen(pipe)
  await once(listener, 'listening')
  for (const task of ['generate', 'db:migrate']) {
    const r = spawnSync(process.execPath, [process.env.npm_execpath, task], { stdio: 'inherit' })
    if (r.status !== 0) throw Error('pnpm ' + task + ' gagal.')
  }
  await startApi()
  if (!closing) {
    web = await createServer({
      root: 'apps/web',
      server: {
        port: env.WEB_PORT,
        strictPort: true,
        proxy: { '/api': 'http://' + (env.HOST === '::' ? '[::1]' : '127.0.0.1') + ':' + env.API_PORT },
      },
    })
    await web.listen()
    web.printUrls()
    web.watcher.add(['apps/api/src', 'packages/shared/src'])
    web.watcher.on('change', async (file) => {
      const normalized = file.replaceAll('\\', '/')
      if (
        closing ||
        restarting ||
        (!normalized.includes('/apps/api/src/') && !normalized.includes('/packages/shared/src/'))
      )
        return
      restarting = true
      try {
        await endApi()
        if (!closing) await startApi()
      } catch (e) {
        fail(e)
      } finally {
        restarting = false
      }
    })
  }
} catch (e) {
  fail(e)
}
