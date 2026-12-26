import {
  addDays,
  addMonths,
  addYears,
  eachMonthOfInterval,
  differenceInCalendarDays,
  startOfWeek,
  startOfYear,
  startOfMonth,
  eachDayOfInterval,
} from './civil'
import { day, fmt } from '../i18n'
import { type Tx } from './schema'
import { cents } from './finance'
export const periods = ['Hari ini', 'Minggu ini', 'Bulan ini', 'Tahun ini', 'Kustom'] as const
export type Period = (typeof periods)[number]
export function rangeFor(period: Period, now: string, custom: string[]) {
  const week = period === 'Minggu ini',
    year = period === 'Tahun ini',
    month = period === 'Bulan ini',
    manual = period === 'Kustom'
  const from = manual
    ? custom[0]
    : day(
        month
          ? startOfMonth(now)
          : week
            ? startOfWeek(now, { weekStartsOn: 1 })
            : year
              ? startOfYear(now)
              : now,
      )
  const to = manual ? custom[1] : now
  const length = differenceInCalendarDays(to, from) + 1
  return {
    from,
    to,
    previous: day(
      month ? addMonths(from, -1) : year ? addYears(from, -1) : addDays(from, week ? -7 : -length),
    ),
    until: day(month ? addMonths(to, -1) : year ? addYears(to, -1) : addDays(to, week ? -7 : -length)),
  }
}
export function within(rows: Tx[], from: string, to: string) {
  return rows.filter((r) => r.start >= from && r.start.slice(0, 10) <= to)
}
export function series(rows: Tx[], from: string, to: string, unit: string) {
  const hourly = from === to,
    monthly = !hourly && (unit === 'Bulanan' || differenceInCalendarDays(to, from) > 100)
  const weekly = !hourly && !monthly && unit === 'Mingguan'
  const key = (s: string) =>
    hourly
      ? s.slice(11, 13)
      : monthly
        ? s.slice(0, 7)
        : weekly
          ? day(startOfWeek(s, { weekStartsOn: 1 }))
          : s.slice(0, 10)
  const points = new Map<string, { label: string; income: number; expense: number }>()
  const add = (s: string, label: string) => {
    if (!points.has(key(s))) points.set(key(s), { label, income: 0, expense: 0 })
  }
  if (hourly)
    for (let i = 0; i < 24; i++) {
      const h = String(i).padStart(2, '0')
      add(from + 'T' + h + ':00', h + ':00')
    }
  else
    for (const d of (monthly ? eachMonthOfInterval : eachDayOfInterval)({ start: from, end: to })) {
      const s = day(d)
      add(s, fmt(d, monthly ? 'MMM' : weekly ? 'd MMM' : 'dd MMM'))
    }
  for (const r of rows) {
    const p = points.get(key(r.start))
    if (p && r.type !== 'Transfer') {
      const field = r.type === 'Pemasukan' ? 'income' : 'expense'
      p[field] = (cents(p[field]) + cents(r.amount)) / 100
    }
  }
  return [...points.values()]
}
export function change(value: number, previous: number) {
  return previous === 0 ? null : Math.round((1000 * (value - previous)) / Math.abs(previous)) / 10
}
