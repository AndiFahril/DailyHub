import { bundle, type Viewer, type document, type fileQuery } from '@dailyhub/shared/contracts'
import { group } from '@dailyhub/shared/domain/schema'
import { fromCSV, toCSV } from '@dailyhub/shared/csv'
import { fromICS, toICS } from '@dailyhub/shared/ics'
import { checkLinks } from '@dailyhub/shared/relations'
import type { z } from 'zod'
import { sanitize } from '../domain/storage'
import type { LedgerRepo } from '../repositories/ledger'
import { bad } from '../errors'
export class Exchange {
  constructor(private repo: LedgerRepo) {}
  async export(viewer: Viewer, { format }: z.infer<typeof fileQuery>) {
    const { prefs, rows } = await this.repo.snapshot(viewer.id)
    const data = group(rows)
    return {
      format,
      content:
        format === 'csv'
          ? toCSV(data)
          : format === 'ics'
            ? toICS(data.event)
            : JSON.stringify({ version: 1, prefs, rows }),
    }
  }
  async preview(viewer: Viewer, { format, content }: z.infer<typeof document>) {
    const existing = format === 'json' ? [] : (await this.repo.snapshot(viewer.id)).rows
    try {
      const result =
        format === 'json'
          ? bundle.parse(JSON.parse(content))
          : { rows: format === 'csv' ? fromCSV(content, group(existing)) : fromICS(content) }
      const rows = result.rows.map(sanitize)
      checkLinks([...existing, ...rows])
      return { ...result, rows }
    } catch {
      throw bad('Berkas tidak valid. Periksa format dan referensi entri.')
    }
  }
}
