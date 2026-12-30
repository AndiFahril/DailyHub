import { send, serial } from './client'
import Dexie, { type Table } from 'dexie'
import { create } from 'zustand'
import { createContext, useContext } from 'react'
import DOMPurify from 'dompurify'
import {
  defaults,
  group,
  schema,
  prefsSchema,
  type Kind,
  type Prefs,
  type Row,
  type Data,
} from '@dailyhub/shared/domain/schema'
import { validTime } from '@dailyhub/shared/domain/calendar'
import { t } from '@dailyhub/shared/i18n'
class Ledger extends Dexie {
  rows!: Table<Row, string>
  prefs!: Table<Prefs, string>
  constructor(id = 'initial') {
    super('DailyHub-v2-' + id)
    this.version(1).stores({ rows: 'id,kind', prefs: '' })
  }
}
export let db = new Ledger()
export function selectCache(id: string) {
  db.close()
  db = new Ledger(id)
}
type Draft = {
  kind: Kind
  row?: Row
  start?: string
  end?: string
  task?: string
  occ?: string
  template?: string
  prefill?: { name?: string; amount?: number; memo?: string }
}
type View = Draft | 'search' | 'quick' | 'alerts' | 'data' | 'tour' | 'focus' | 'custom'
interface Store {
  view?: View
  open: (v?: View) => void
  message: string
  notice: number
  reversible?: boolean
  undo: number
  redo: number
  preview?: Row[]
  previewPrefs?: Partial<Prefs>
  locked: boolean
  pinEnabled: boolean
}
export const useUI = create<Store>((set) => ({
  open: (view) => set({ view }),
  message: '',
  notice: 0,
  undo: 0,
  redo: 0,
  pinEnabled: !!localStorage.getItem('ll-pin'),
  locked: !!localStorage.getItem('ll-pin'),
}))
export const open = (view?: View) => useUI.getState().open(view)
let timer: number
export function toast(message: string, reversible = false) {
  useUI.setState({ message, reversible, notice: useUI.getState().notice + 1 })
  clearTimeout(timer)
  timer = window.setTimeout(() => useUI.setState({ message: '' }), 4000)
}
export const LedgerContext = createContext<{ data: Data; prefs: Prefs }>({
  data: group([]),
  prefs: defaults,
})
export const useLedger = () => useContext(LedgerContext)
export const configure = (p: Partial<Prefs>) =>
  serial(async () => {
    const prefs = prefsSchema.parse({ ...defaults, ...(await db.prefs.get('app')), ...p })
    await send({ prefs })
    await db.prefs.put(prefs, 'app')
  })
export const sanitize = (html: string) =>
  DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'h1',
      'h2',
      'h3',
      'ul',
      'ol',
      'li',
      'table',
      'thead',
      'tbody',
      'tr',
      'td',
      'th',
      'blockquote',
      'em',
      'strong',
      'pre',
      'code',
      'a',
      's',
      'label',
      'span',
      'div',
      'u',
      'hr',
    ],
    ALLOWED_ATTR: ['type', 'checked', 'data-type', 'data-checked', 'href', 'rel', 'colspan', 'rowspan'],
    ALLOWED_URI_REGEXP: /^https?:/i,
  })
export function validate(row: unknown): Row {
  const r = schema.parse(row)
  if (r.kind === 'event' && !r.allDay && !validTime(r))
    throw Error('Periksa waktu lokal dan zona waktu kegiatan.')
  return r.kind === 'note' ? { ...r, html: sanitize(r.html) } : r
}
type Change = { ids: string[]; before: Row[]; after: Row[] }
type Steps = Change | { key: 'order' | 'folderOrder'; before: string[]; after: string[] }
const past: Steps[] = [],
  future: Steps[] = []
function rememberStep(c: Steps) {
  past.push(c)
  if (past.length > 40) past.shift()
  future.length = 0
  sync()
}
function reportMove(e: unknown) {
  toast(e instanceof Error ? e.message : 'Posisi tidak tersimpan.')
}
export function moveRows(rows: Row[]) {
  return commit(rows, [], 'Dipindahkan', true, true).catch(reportMove)
}
export function movePreference(key: 'order' | 'folderOrder', after: string[]) {
  return serial(async () => {
    const prefs = (await db.prefs.get('app')) ?? defaults
    const next = prefsSchema.parse({ ...prefs, [key]: after })
    useUI.setState({ previewPrefs: { [key]: after } })
    try {
      await send({ prefs: next })
      await db.prefs.put(next, 'app')
      rememberStep({ key, before: prefs[key] ?? [], after })
      toast('Dipindahkan', true)
    } catch (e) {
      useUI.setState({ previewPrefs: undefined })
      throw e
    }
  }).catch(reportMove)
}
function sync() {
  useUI.setState({ undo: past.length, redo: future.length })
}
export function clearHistory() {
  past.length = future.length = 0
  sync()
}
async function replace(ids: string[], rows: Row[]) {
  await db.rows.bulkDelete(ids)
  await db.rows.bulkPut(rows)
}
export async function commit(
  rows: Row[],
  remove: string[] = [],
  message = 'Tersimpan',
  remember = true,
  optimistic = false,
) {
  const after = rows.map(validate),
    ids = [...new Set([...remove, ...after.map((r) => r.id)])]
  if (!ids.length) return
  return serial(async () => {
    const before = (await db.rows.bulkGet(ids)).filter((x) => x !== undefined)
    if (optimistic) useUI.setState({ preview: after })
    try {
      await send({ rows: after, remove })
      await db.transaction('rw', db.rows, () => replace(ids, after))
    } catch (e) {
      if (optimistic) useUI.setState({ preview: undefined })
      throw e
    }
    if (remember) rememberStep({ before, after, ids })
    if (message) toast(message, remember)
  })
}
export async function historyStep(back = true) {
  return serial(async () => {
    const from = back ? past : future,
      to = back ? future : past,
      c = from.at(-1)
    if (!c) return
    if ('key' in c) {
      const prefs = (await db.prefs.get('app')) ?? defaults
      if (JSON.stringify(prefs[c.key] ?? []) !== JSON.stringify(back ? c.after : c.before)) {
        clearHistory()
        return toast('Urutan telah berubah.')
      }
      const next = { ...prefs, [c.key]: back ? c.before : c.after }
      await send({ prefs: next })
      await db.prefs.put(next, 'app')
      from.pop()
      to.push(c)
      sync()
      return toast(back ? 'Perubahan dibatalkan' : 'Perubahan diterapkan lagi')
    }

    const current = (await db.rows.bulkGet(c.ids)).filter((x) => x !== undefined)
    const compare = new Map((back ? c.after : c.before).map((x) => [x.id, JSON.stringify(x)]))
    if (
      compare.size !== current.length ||
      current.some((r) => compare.get(r.id) !== JSON.stringify(r))
    ) {
      clearHistory()
      return toast('Data telah berubah. Riwayat dibersihkan.')
    }
    const rows = back ? c.before : c.after
    await send({ rows, remove: c.ids.filter((id) => !rows.some((r) => r.id === id)) })
    await db.transaction('rw', db.rows, () => replace(c.ids, rows))
    from.pop()
    to.push(c)
    sync()
    toast(back ? 'Perubahan dibatalkan' : 'Perubahan diterapkan lagi')
  })
}
export function edit(row: Row, occ?: string) {
  open({ kind: row.kind, row, occ })
}
export async function erase(row: Row, data: Data) {
  if (
    row.kind === 'category' &&
    (data.tx.some((x) => x.category === row.id || x.sub === row.id) ||
      data.budget.some((x) => x.category === row.id) ||
      data.category.some((x) => x.parent === row.id))
  )
    return toast('Kategori masih digunakan. Arsipkan kategori ini.')
  if (row.kind === 'wallet' && data.tx.some((x) => x.wallet === row.id || x.to === row.id))
    return toast('Dompet ini masih digunakan.')
  if (!confirm('Hapus ' + row.name + '?')) return
  if (row.kind === 'note' || row.kind === 'task')
    await commit([{ ...row, deleted: Date.now() }], [], 'Dipindahkan ke sampah')
  else await commit([], [row.id], t.remove + ' berhasil')
  open()
}
export async function wipeDemo() {
  const all = await db.rows.toArray()
  const { clearDemo } = await import('@dailyhub/shared/demo')
  const patch = clearDemo(all)
  await commit(patch.rows, patch.remove, 'Data demo dihapus')
}
