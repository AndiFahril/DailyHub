import { addDays, differenceInCalendarDays } from './civil'
import { day } from '../i18n'
import type { Item, Tx } from './schema'
import { dates } from './repeat'
export const cents = (x: number) => Math.round(x * 100)
export function sum(rows: { amount: number }[]) {
  return rows.reduce((s, x) => s + cents(x.amount), 0) / 100
}
export function balances(wallets: Item<'wallet'>[], rows: Tx[]) {
  const totals = new Map(wallets.map((w) => [w.id, cents(w.opening)]))
  for (const r of rows) {
    const a = cents(r.amount)
    totals.set(r.wallet, (totals.get(r.wallet) ?? 0) + (r.type === 'Pemasukan' ? a : -a))
    if (r.type === 'Transfer') totals.set(r.to, (totals.get(r.to) ?? 0) + a)
  }
  return wallets.map((w) => ({ ...w, amount: (totals.get(w.id) ?? 0) / 100 }))
}
export function totals(rows: Tx[]) {
  const income = sum(rows.filter((x) => x.type === 'Pemasukan')),
    expense = sum(rows.filter((x) => x.type === 'Pengeluaran'))
  return { income, expense, net: (cents(income) - cents(expense)) / 100 }
}
export function budget(r: Item<'budget'>, rows: Tx[]) {
  const used = sum(
    rows.filter(
      (x) => x.category === r.category && x.type === 'Pengeluaran' && x.start.startsWith(r.month),
    ),
  )
  const percent = (100 * cents(used)) / cents(r.amount)
  return {
    used,
    percent,
    warning: percent >= 100 ? 'Batas tercapai' : percent >= 80 ? 'Hampir habis' : '',
  }
}
export function goal(r: Item<'goal' | 'debt'>, now: string) {
  const paid = sum(r.payments),
    remaining = Math.max(0, (cents(r.amount) - cents(paid)) / 100)
  const first = r.payments.map((x) => x.date).sort()[0]
  const duration = first ? differenceInCalendarDays(now, first) + 1 : 0
  return {
    paid,
    remaining,
    percent: (paid / r.amount) * 100,
    eta:
      paid && duration > 0 && remaining && (remaining * duration) / paid < 2500000
        ? day(addDays(now, Math.ceil((remaining * duration) / paid)))
        : '',
  }
}
export function dueRows(tx: Tx[], now: string) {
  const changes: Tx[] = []
  for (const r of tx) {
    if (r.freq === 'Tidak') continue
    const seen = new Set(r.posted)
    const pending = dates(r, r.posted.at(-1) ?? r.start.slice(0, 10), now.slice(0, 10)).filter(
      (d) => d !== r.start.slice(0, 10) && d + r.start.slice(10) <= now && !seen.has(d),
    )
    if (pending.length)
      changes.push(
        { ...r, posted: [...r.posted, ...pending] },
        ...pending.map((d) => ({
          ...r,
          id: r.id + '@' + d,
          source: r.id,
          start: d + r.start.slice(10),
          freq: 'Tidak' as const,
          posted: [],
          except: [],
          until: '',
          photo: '',
        })),
      )
  }
  return changes
}
export type Filter = {
  query: string
  from: string
  to: string
  category: string
  wallet: string
  tag: string
  min: string
  max: string
  sort: string
  type: string
}
export function filterTx(tx: Tx[], f: Filter) {
  return tx
    .filter(
      (r) =>
        (!f.query ||
          [r.name, r.memo, ...r.tags].join(' ').toLowerCase().includes(f.query.toLowerCase())) &&
        (!f.from || r.start >= f.from) &&
        (!f.to || r.start.slice(0, 10) <= f.to) &&
        (!f.category || r.category === f.category || r.sub === f.category) &&
        (!f.wallet || r.wallet === f.wallet || r.to === f.wallet) &&
        (!f.type || r.type === f.type) &&
        (!f.tag || r.tags.some((t) => t.toLowerCase().includes(f.tag.toLowerCase()))) &&
        r.amount >= Number(f.min) &&
        (!f.max || r.amount <= Number(f.max)),
    )
    .sort((a, b) =>
      f.sort === 'Terbesar'
        ? b.amount - a.amount
        : f.sort === 'Terkecil'
          ? a.amount - b.amount
          : f.sort === 'Terlama'
            ? a.start.localeCompare(b.start)
            : b.start.localeCompare(a.start),
    )
}
