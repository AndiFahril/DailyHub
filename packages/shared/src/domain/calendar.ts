import { TZDate } from '@date-fns/tz'
import { addDays, differenceInCalendarDays, format, parseISO } from './civil'
import { day, stamp } from '../i18n'
import { dates } from './repeat'
import { type Appointment, type Data, type Tx, type Item, todayZone } from './schema'
import { goal } from './finance'
export const wall = (instant: Date, zone: string) =>
  format(new TZDate(instant, zone), "yyyy-MM-dd'T'HH:mm")
export function instant(s: string, zone: string) {
  const [y, m, d, h, i] = s.split(/[-T:]/).map(Number)
  return new Date(+new TZDate(y, m - 1, d, h, i, 0, 0, zone))
}
export function validTime(e: Appointment) {
  return (
    [e.start, e.end].every((s) => wall(instant(s, e.zone), e.zone) === s) &&
    instant(e.start, e.zone) < instant(e.end, e.zone)
  )
}
export type Slot = {
  row: Appointment | Tx | Item<'debt'>
  occ: string
  start: Date
  end: Date
  color: string
  all: boolean
  alerts: number[]
}
export function expand(r: Appointment, from: string, to: string, displayZone = todayZone): Slot[] {
  const span = differenceInCalendarDays(r.end, r.start)
  const result: Slot[] = []
  for (const occ of dates(r, day(addDays(from, -span - 2)), day(addDays(to, 2)))) {
    const when = occ + r.start.slice(10),
      until = day(addDays(occ, span)) + r.end.slice(10)
    const start = instant(when, r.allDay ? displayZone : r.zone),
      end = instant(until, r.allDay ? displayZone : r.zone)
    if (!r.allDay && (wall(start, r.zone) !== when || wall(end, r.zone) !== until)) continue
    if (
      start < end &&
      wall(start, displayZone).slice(0, 10) <= to &&
      end > instant(from + 'T00:00', displayZone)
    )
      result.push({ row: r, occ, start, end, color: r.color, all: r.allDay, alerts: r.alerts })
  }
  return result
}
export function schedule(data: Data, from: string, to: string, displayZone = todayZone): Slot[] {
  const slots = data.event.flatMap((r) => expand(r, from, to, displayZone))
  for (const r of data.tx) {
    if (r.freq === 'Tidak') continue
    for (const occ of dates(r, from, to)) {
      const start = instant(occ + r.start.slice(10), displayZone)
      slots.push({
        row: r,
        occ,
        start,
        end: new Date(+start + 1800000),
        color: '#d16a29',
        alerts: [30],
        all: false,
      })
    }
  }
  for (const r of data.debt) {
    if (r.due >= from && r.due <= to && goal(r, from).remaining > 0) {
      const start = instant(r.due + 'T09:00', displayZone)
      slots.push({
        row: r,
        occ: r.due,
        start,
        end: new Date(+start + 1800000),
        color: '#dc5264',
        all: false,
        alerts: [1440, 60],
      })
    }
  }
  return slots.sort((a, b) => +a.start - +b.start)
}
export const onDate = (slots: Slot[], d: string) =>
  slots.filter((x) => day(x.start) <= d && x.end > parseISO(d))
export const slotLastDay = (s: Slot) => day(new Date(Math.max(+s.start, +s.end - 1)))
export const isMultiDay = (s: Slot) => day(s.start) < slotLastDay(s)
export type SpanSegment = {
  slot: Slot
  startCol: number
  endCol: number
  span: number
  lane: number
  startsHere: boolean
  endsHere: boolean
  multi: boolean
}
export function spanSegments(slots: Slot[], days: string[]): SpanSegment[] {
  if (!days.length) return []
  const first = days[0],
    last = days[days.length - 1]
  const raw: Omit<SpanSegment, 'lane'>[] = []
  for (const slot of slots) {
    const a = day(slot.start),
      b = slotLastDay(slot)
    if (b < first || a > last) continue
    const startCol = a <= first ? 0 : days.indexOf(a)
    const endCol = b >= last ? days.length - 1 : days.indexOf(b)
    if (startCol < 0 || endCol < 0) continue
    raw.push({
      slot,
      startCol,
      endCol,
      span: endCol - startCol + 1,
      startsHere: a >= first,
      endsHere: b <= last,
      multi: a < b || slot.all,
    })
  }
  raw.sort(
    (x, y) =>
      (y.multi ? 1 : 0) - (x.multi ? 1 : 0) ||
      x.startCol - y.startCol ||
      y.span - x.span ||
      +x.slot.start - +y.slot.start ||
      x.slot.row.id.localeCompare(y.slot.row.id),
  )
  const lanes: boolean[][] = []
  return raw.map((seg) => {
    let lane = lanes.findIndex((row) => {
      for (let c = seg.startCol; c <= seg.endCol; c++) if (row[c]) return false
      return true
    })
    if (lane < 0) {
      lane = lanes.length
      lanes.push(Array(days.length).fill(false))
    }
    for (let c = seg.startCol; c <= seg.endCol; c++) lanes[lane][c] = true
    return { ...seg, lane }
  })
}
export const overlaps = (a: Pick<Slot, 'start' | 'end'>, b: Pick<Slot, 'start' | 'end'>) =>
  a.start < b.end && a.end > b.start
export function layout(slots: Slot[]) {
  const out: { slot: Slot; col: number; cols: number }[] = []
  let ends: number[] = [],
    first = 0
  function flush() {
    for (let i = first; i < out.length; i++) out[i].cols = ends.length
    first = out.length
    ends = []
  }
  for (const slot of [...slots].sort((a, b) => +a.start - +b.start || +b.end - +a.end)) {
    if (ends.every((end) => end <= +slot.start)) flush()
    let col = ends.findIndex((end) => end <= +slot.start)
    if (col < 0) col = ends.length
    ends[col] = +slot.end
    out.push({ slot, col, cols: 1 })
  }
  flush()
  return out
}
export const scopes = ['Hanya kegiatan ini', 'Ini dan seterusnya', 'Semua kegiatan'] as const
export type Scope = (typeof scopes)[number]
export function revise(
  original: Appointment,
  next: Appointment | null,
  occ: string,
  scope: Scope,
  id: string,
) {
  const rows: Appointment[] = [],
    remove: string[] = []
  if (original.freq === 'Tidak' || scope === scopes[2]) {
    if (next) rows.push({ ...next, id: original.id })
    else remove.push(original.id)
  } else if (scope === scopes[0]) {
    rows.push({ ...original, except: [...new Set([...original.except, occ])] })
    if (next) rows.push({ ...next, id, freq: 'Tidak', except: [], until: '', days: [] })
  } else {
    if (occ <= original.start.slice(0, 10)) remove.push(original.id)
    else rows.push({ ...original, until: day(addDays(occ, -1)) })
    if (next) rows.push({ ...next, id, except: next.except.filter((d) => d >= occ) })
  }
  return { rows, remove }
}
export function timing(slot: Slot, date: string) {
  return {
    start: day(slot.start) < date ? 0 : slot.start.getHours() * 60 + slot.start.getMinutes(),
    end: day(slot.end) > date ? 1440 : slot.end.getHours() * 60 + slot.end.getMinutes(),
  }
}
export const snap = (minutes: number, step: number) =>
  Math.max(0, Math.min(1440, Math.round(minutes / step) * step))
export function localRange(date: string, start: number, end: number) {
  const d = parseISO(date),
    s = new Date(+d),
    e = new Date(+d)
  s.setMinutes(start)
  e.setMinutes(end)
  return { start: stamp(s), end: stamp(e) }
}
