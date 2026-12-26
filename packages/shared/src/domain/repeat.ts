import {
  addDays,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  startOfWeek,
  parseISO,
} from './civil'
import type { Appointment, Tx } from './schema'
import { day } from '../i18n'
// Evaluate each calendar date against the original anchor, never against a clamped month.
export function dates(r: Appointment | Tx, from: string, to: string): string[] {
  const origin = r.start.slice(0, 10),
    end = r.until && r.until < to ? r.until : to
  if (origin > end || from > end) return []
  const skip = new Set(r.except)
  if (r.freq === 'Tidak') return origin >= from && !skip.has(origin) ? [origin] : []
  const anchor = parseISO(origin),
    days = r.kind === 'event' && r.days.length ? r.days : [anchor.getDay()]
  const result: string[] = []
  const week = startOfWeek(anchor, { weekStartsOn: 1 }),
    stop = parseISO(end)
  for (let d = parseISO(from < origin ? origin : from); d <= stop; d = addDays(d, 1)) {
    const key = day(d)
    if (skip.has(key)) continue
    const hit =
      r.freq === 'Harian'
        ? differenceInCalendarDays(d, anchor) % r.interval === 0
        : r.freq === 'Mingguan'
          ? days.includes(d.getDay()) &&
            Math.floor(differenceInCalendarDays(d, week) / 7) % r.interval === 0
          : r.freq === 'Bulanan'
            ? d.getDate() === anchor.getDate() &&
              differenceInCalendarMonths(d, anchor) % r.interval === 0
            : d.getDate() === anchor.getDate() &&
              d.getMonth() === anchor.getMonth() &&
              (d.getFullYear() - anchor.getFullYear()) % r.interval === 0
    if (hit) result.push(key)
  }
  return result
}
