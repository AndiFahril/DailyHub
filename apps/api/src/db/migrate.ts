import { connect } from './client'
import { migrate } from './migrations'
import { loadConfig } from '../config'
const { DATABASE_URL } = loadConfig()
const db = connect(DATABASE_URL)
try {
  await migrate(db, !DATABASE_URL.startsWith('file:'))
  console.log('Migrasi database selesai.')
} finally {
  await db.$disconnect()
}
