import { send, serial } from './client'
import { checkLinks } from '@dailyhub/shared/relations'
export { checkLinks } from '@dailyhub/shared/relations'
import { fromCSV } from '@dailyhub/shared/csv'
export { fromCSV, toCSV } from '@dailyhub/shared/csv'
import { z } from 'zod'

import { type Data, type Row, type Prefs, group, prefsSchema } from '@dailyhub/shared/domain/schema'
import { validate, db, clearHistory, commit } from './store'
import { decrypt } from './security'
export function download(text: string, file: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export type Pack = { rows: Row[]; prefs?: Prefs }
export async function parseFile(file: File, password: string, data: Data): Promise<Pack> {
  if (file.size > 100_000_000) throw Error('Berkas melebihi 100 MB.')
  const text = await file.text()
  if (/\.csv$/i.test(file.name)) return { rows: fromCSV(text, data) }
  if (/\.ics$/i.test(file.name)) return { rows: (await import('@dailyhub/shared/ics')).fromICS(text) }
  let raw: unknown = JSON.parse(text)
  if (typeof raw === 'object' && raw && 'format' in raw && raw.format === 'LL-AES-1')
    raw = JSON.parse(
      await decrypt(
        z.object({ salt: z.string(), iv: z.string(), payload: z.string() }).parse(raw),
        password,
      ),
    )
  const pack = z
    .object({ version: z.literal(1), rows: z.array(z.unknown()), prefs: prefsSchema })
    .parse(raw)
  const rows = pack.rows.map(validate)
  checkLinks(rows)
  return { rows, prefs: pack.prefs }
}
export async function restore(pack: Pack, full: boolean) {
  if (full && pack.prefs) {
    const prefs = pack.prefs
    checkLinks(pack.rows)
    await serial(async () => {
      await send({ rows: pack.rows, prefs, replace: true })
      await db.transaction('rw', db.rows, db.prefs, async () => {
        await db.rows.clear()
        await db.rows.bulkAdd(pack.rows)
        await db.prefs.put(prefs, 'app')
      })
      clearHistory()
    })
  } else {
    const merged = new Map((await db.rows.toArray()).map((r) => [r.id, r]))
    for (const row of pack.rows) {
      const old = merged.get(row.id)
      if (old && old.kind !== row.kind) throw Error('Jenis data untuk ID yang sama berbeda.')
      merged.set(row.id, row)
    }
    checkLinks([...merged.values()])
    await commit(pack.rows)
  }
}
export function summary(pack: Pack) {
  return Object.values(group(pack.rows))
    .filter((a) => a.length)
    .map((a) => [a[0].kind, a.length] as const)
}
