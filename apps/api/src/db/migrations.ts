import type { Database } from './client'
const statements = [
  'CREATE TABLE "User" (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, zone TEXT NOT NULL, slot TEXT UNIQUE, prefs TEXT NOT NULL, revision INTEGER DEFAULT 0 NOT NULL, created TEXT NOT NULL)',
  'CREATE TABLE "Session" (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE, access TEXT NOT NULL UNIQUE, refresh TEXT NOT NULL UNIQUE, expires TEXT NOT NULL, deadline TEXT NOT NULL, revoked TEXT)',
  'CREATE INDEX sessions_by_owner ON "Session"(owner)',
  'CREATE TABLE "Entry" (owner TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE, id TEXT NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL, search TEXT NOT NULL, updated TEXT NOT NULL, deleted TEXT, PRIMARY KEY(owner,id))',
  'CREATE INDEX owned_entries ON "Entry"(owner,kind,deleted,id)',
  'CREATE TABLE "Audit" (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE, at TEXT NOT NULL, action TEXT NOT NULL, count INTEGER NOT NULL)',
  'CREATE INDEX owned_audit ON "Audit"(owner,at)',
]
const migrations = [
  { name: '001-core', statements },
  {
    name: '002-recovery',
    statements: [
      'CREATE TABLE "Recovery" (digest TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE, kind TEXT NOT NULL, expires TEXT)',
      'CREATE INDEX recovery_owner ON "Recovery"(owner,kind)',
    ],
  },
]
export async function migrate(db: Database, pg: boolean) {
  await db.$transaction(
    async (tx) => {
      if (pg) await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(17173348)')
      await tx.$executeRawUnsafe(
        'CREATE TABLE IF NOT EXISTS "Migration" (name TEXT PRIMARY KEY, applied TEXT NOT NULL)',
      )
      const applied = await tx.$queryRaw<{ name: string }[]>`SELECT name FROM "Migration"`
      for (const m of migrations) {
        if (applied.some((r) => r.name === m.name)) continue
        for (const sql of m.statements) await tx.$executeRawUnsafe(sql)
        if (pg && m.name === '001-core')
          await tx.$executeRawUnsafe(
            'CREATE INDEX entry_text ON "Entry" USING GIN (to_tsvector(\'simple\',search))',
          )
        await tx.$executeRaw`INSERT INTO "Migration"(name, applied) VALUES (${m.name}, ${new Date().toISOString()})`
      }
    },
    { timeout: 30000 },
  )
}
