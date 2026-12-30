import { schedule, layout, wall } from '@dailyhub/shared/domain/calendar'
import { balances, totals, budget, dueRows, goal } from '@dailyhub/shared/domain/finance'
import { schema, group } from '@dailyhub/shared/domain/schema'
import type { LedgerRepo } from '../repositories/ledger'
import { type Viewer, type Change } from '@dailyhub/shared/contracts'
import { checkLinks } from '@dailyhub/shared/relations'
import { t } from '@dailyhub/shared/i18n'
import { bad, AppError } from '../errors'
import { sanitize, decode } from '../domain/storage'
export class Ledger {
  constructor(readonly repo: LedgerRepo) {}
  async change(viewer: Viewer, patch: Change, action?: string) {
    const rows = patch.rows.map(sanitize)
    const type =
      action ??
      (patch.replace
        ? 'Pemulihan penuh'
        : patch.remove.length
          ? 'Hapus'
          : rows.length
            ? 'Simpan ' + t[rows[0].kind]
            : 'Preferensi')
    return this.repo.commit(viewer, { ...patch, rows }, type, (combined) => {
      try {
        checkLinks(combined)
      } catch (e) {
        throw bad(e instanceof Error ? e.message : 'Dompet, kategori atau anggaran tidak konsisten.')
      }
    })
  }
  async postDue(viewer: Viewer) {
    const { rows, revision } = await this.repo.recurring(viewer.id)
    const changes = dueRows(group(rows).tx, wall(new Date(), viewer.zone))
    if (!changes.length) return { revision }
    for (const row of changes) schema.parse(row)
    return this.change(
      viewer,
      { rows: changes, revision, remove: [], replace: false },
      'Transaksi berkala',
    )
  }
  async facets(viewer: Viewer) {
    const { rows } = await this.repo.snapshot(viewer.id)
    const live = rows.filter((x) => !('deleted' in x && x.deleted))
    const distinct = (values: string[]) =>
      [...new Set(values.filter(Boolean))].sort((x, y) => x.localeCompare(y, 'id'))
    return {
      folders: distinct(live.flatMap((r) => ('folder' in r ? [r.folder] : []))),
      tags: distinct(live.flatMap((r) => ('tags' in r ? r.tags : []))),
    }
  }
  async focus(viewer: Viewer, input: { revision: number; id: string; seconds: number }) {
    const found = await this.repo.lookup(viewer.id, input.id)
    if (!found || found.deleted || found.kind !== 'task')
      throw new AppError(404, 'NOT_FOUND', 'Tugas tidak tersedia.')
    const previous = decode(found.payload)
    if (previous.kind !== 'task') throw bad('Tugas tidak sesuai.')
    const task = { ...previous, seconds: previous.seconds + input.seconds, updated: Date.now() }
    if (!Number.isSafeInteger(task.seconds)) throw bad('Durasi di luar batas.')
    const saved = await this.change(
      viewer,
      { revision: input.revision, rows: [task], remove: [], replace: false },
      'Sesi fokus',
    )
    return { ...saved, task }
  }
  async calendar(viewer: Viewer, range: { from: string; to: string }) {
    const data = group((await this.repo.snapshot(viewer.id)).rows)
    const slots = schedule(data, range.from, range.to, viewer.zone)
    return [false, true]
      .flatMap((all) => layout(slots.filter((s) => s.all === all)))
      .map(({ slot, col, cols }) => ({
        id: slot.row.id,
        kind: slot.row.kind,
        name: slot.row.name,
        occ: slot.occ,
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
        all: slot.all,
        offsets: slot.alerts,
        column: col,
        columns: cols,
      }))
      .sort((x, y) => x.start.localeCompare(y.start))
  }
  async finance(viewer: Viewer, period: string) {
    const data = group((await this.repo.snapshot(viewer.id)).rows)
    const today = wall(new Date(), viewer.zone).slice(0, 10)
    return {
      totals: totals(data.tx.filter((x) => x.start.startsWith(period))),
      wallets: balances(data.wallet, data.tx),
      budgets: data.budget
        .filter((b) => b.month === period)
        .map((b) => ({ id: b.id, ...budget(b, data.tx) })),
      progress: [...data.goal, ...data.debt].map((x) => ({ id: x.id, ...goal(x, today) })),
    }
  }
  async restore(viewer: Viewer, id: string, revision: number) {
    const found = await this.repo.lookup(viewer.id, id)
    if (!found?.deleted) throw new AppError(404, 'NOT_FOUND', 'Entri sampah tidak ditemukan.')
    const r = decode(found.payload)
    if (r.kind === 'note' || r.kind === 'task') delete r.deleted
    return this.change(viewer, { rows: [r], remove: [], replace: false, revision }, 'Pulihkan')
  }
}
