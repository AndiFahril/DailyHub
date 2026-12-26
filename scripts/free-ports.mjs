import { createConnection } from 'node:net'
import { pipe } from './ports.mjs'
const socket = createConnection(pipe, () => socket.write('stop\n'))
socket.on('data', (data) => console.log(data.toString()))
socket.setTimeout(15000, () => socket.destroy(Error('Waktu tunggu habis')))
socket.on('error', (e) => {
  console.log(
    'Tidak terhubung ke server dev folder ini. Proses lain dibiarkan berjalan.',
    e.code ?? e.message,
  )
  if (!['ENOENT', 'ECONNREFUSED'].includes(e.code)) process.exitCode = 1
})
