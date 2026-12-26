import { existsSync, writeFileSync, readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
if (existsSync('.env')) {
  console.log('Konfigurasi .env sudah ada. Tidak ditimpa.')
} else {
  const key = () => randomBytes(24).toString('hex')
  const config = readFileSync('.env.example', 'utf8')
    .replace('BOOTSTRAP_CODE=', 'BOOTSTRAP_CODE=' + key())
    .replace('POSTGRES_PASSWORD=', 'POSTGRES_PASSWORD=' + key())
  writeFileSync('.env', config, { flag: 'wx', mode: 0o600 })
  console.log('Buka .env dan salin BOOTSTRAP_CODE untuk membuat akun pertama.')
}
