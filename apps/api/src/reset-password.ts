import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { emailRequest, newPassword } from '@dailyhub/shared/contracts'
import { connect } from './db/client'
import { loadConfig } from './config'
import { AuthRepo } from './repositories/auth'
import { protect } from './services/auth'
import { verify } from '@node-rs/argon2'
async function reset() {
  if (process.argv.length !== 2 || !process.stdin.isTTY || !process.stdout.isTTY)
    throw Error('Gunakan terminal interaktif tanpa argumen.')
  const config = loadConfig()
  const db = connect(config.DATABASE_URL)
  const repo = new AuthRepo(db)
  let hidden = false
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!hidden) process.stdout.write(chunk)
      done()
    },
  })
  const rl = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 })
  const cancel = new AbortController()
  rl.on('SIGINT', () => cancel.abort())
  async function ask(label: string) {
    process.stdout.write(label)
    const answer = await rl.question('', { signal: cancel.signal })
    if (hidden) console.log()
    return answer
  }
  try {
    const parsed = emailRequest.safeParse({ email: await ask('Surel akun: ') })
    const found = parsed.success ? await repo.identity(parsed.data.email) : null
    if (!found || (config.MODE === 'personal' && found.slot !== 'owner'))
      throw Error('Akun tidak tersedia.')
    hidden = true
    const next = await ask('Kata sandi baru (12–160 karakter): ')
    if (next !== (await ask('Ulangi kata sandi: '))) throw Error('Kata sandi tidak sama.')
    if (!newPassword.safeParse(next).success || (await verify(found.hash, next)))
      throw Error('Gunakan frasa baru yang unik sepanjang 12–160 karakter.')
    await repo.password(found.id, found.hash, await protect(next), 'Reset lokal')
    console.log('Kata sandi diperbarui. Semua sesi dan kode lama dicabut.')
  } finally {
    rl.close()
    await db.$disconnect()
  }
}
reset().catch((e) => {
  console.error(
    e instanceof Error && e.constructor === Error && !e.message.includes('\n')
      ? e.message
      : 'Reset dibatalkan atau gagal. Periksa database dan migrasi.',
  )
  process.exitCode = 1
})
