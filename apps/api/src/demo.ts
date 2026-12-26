import { loadConfig } from './config'
import { connect } from './db/client'
import { AuthRepo } from './repositories/auth'
import { LedgerRepo } from './repositories/ledger'
import { Ledger } from './services/ledger'
import { demoRows, realisticDemoRows, clearDemo } from '@dailyhub/shared/demo'
import { toZonedTime } from 'date-fns-tz'

const args = process.argv.slice(2).filter((s) => s !== '--')
const [action, email] = args
if (!['seed', 'clear'].includes(action)) throw Error('Gunakan pnpm seed:demo atau pnpm seed:demo:reset.')
const config = loadConfig()
if (config.NODE_ENV === 'production')
  throw Error('Script demo tidak boleh dijalankan di lingkungan production.')
const db = connect(config.DATABASE_URL)
try {
  const auth = new AuthRepo(db)
  const account = email
    ? await auth.identity(email.trim().toLowerCase())
    : config.MODE === 'personal'
      ? await db.user.findFirst({ where: { slot: 'owner' } })
      : null
  if (!account) throw Error('Akun tidak ditemukan. Buat akun terlebih dulu atau sertakan email.')
  const service = new Ledger(new LedgerRepo(db, !config.DATABASE_URL.startsWith('file:')))
  const { rows, prefs, revision } = await service.repo.snapshot(account.id)
  const useFull = args.includes('--full')
  const patch =
    action === 'seed'
      ? {
          rows: (useFull ? demoRows : realisticDemoRows)(
            rows,
            toZonedTime(new Date(), account.zone),
            account.zone,
          ),
          remove: [],
        }
      : clearDemo(rows)
  await service.change(
    account,
    { ...patch, prefs: { ...prefs, welcome: false }, revision, replace: false },
    action === 'seed' ? 'Muat demo' : 'Hapus demo',
  )
  console.log(action === 'seed' ? 'Data demo berhasil dimuat.' : 'Data demo berhasil dihapus.')
} finally {
  await db.$disconnect()
}
