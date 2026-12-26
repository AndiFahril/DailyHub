import ICAL from 'ical.js'
import { addDays, addHours } from './domain/civil'
import { instant, wall, validTime } from './domain/calendar'
import { day, stamp } from './i18n'
import { schema, todayZone, uid, type Appointment, frequencies } from './domain/schema'
const freq = ['', 'DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'],
  days = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const escapeText = (s: string) =>
  s
    .replaceAll('\\', '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/[,;]/g, (x) => '\\' + x)
const compact = (s: string) => s.replace(/[-:]/g, '') + (s.length > 10 ? '00' : '')
export function toICS(rows: Appointment[]) {
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DailyHub//ID']
  for (const e of rows) {
    const type = e.allDay ? ';VALUE=DATE' : e.zone === 'UTC' ? '' : ';TZID=' + e.zone
    const value = (s: string) =>
      compact(e.allDay ? s.slice(0, 10) : s) + (e.zone === 'UTC' && !e.allDay ? 'Z' : '')
    out.push(
      'BEGIN:VEVENT',
      'UID:' + escapeText(e.id) + '@dailyhub',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'SUMMARY:' + escapeText(e.name),
      'DTSTART' + type + ':' + value(e.start),
      'DTEND' + type + ':' + value(e.end),
      'LOCATION:' + escapeText(e.location),
      'DESCRIPTION:' + escapeText(e.details),
      'CATEGORIES:' + escapeText(e.category),
      'X-LL-COLOR:' + e.color,
    )
    if (e.link) out.push('URL:' + e.link.replace(/[\r\n]/g, ''))
    if (e.people) out.push('X-LL-PEOPLE:' + escapeText(e.people))
    if (e.freq !== 'Tidak')
      out.push(
        'RRULE:FREQ=' +
          freq[frequencies.indexOf(e.freq)] +
          ';INTERVAL=' +
          e.interval +
          (e.freq === 'Mingguan' && e.days.length
            ? ';BYDAY=' + e.days.map((i) => days[i]).join(',')
            : '') +
          (e.until
            ? ';UNTIL=' +
              (e.allDay
                ? compact(e.until)
                : instant(e.until + 'T23:59', e.zone)
                    .toISOString()
                    .replace(/[-:]/g, '')
                    .slice(0, 15) + 'Z')
            : ''),
      )
    for (const d of e.except) out.push('EXDATE' + type + ':' + value(d + e.start.slice(10)))
    for (const a of e.alerts)
      out.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:' + escapeText(e.name),
        'TRIGGER:-PT' + a + 'M',
        'END:VALARM',
      )
    out.push('END:VEVENT')
  }
  const encoder = new TextEncoder()
  return [...out, 'END:VCALENDAR', '']
    .map((line) => {
      let count = 0,
        folded = ''
      for (const char of line) {
        const size = encoder.encode(char).length
        if (count + size > 75) {
          folded += '\r\n '
          count = 1
        }
        folded += char
        count += size
      }
      return folded
    })
    .join('\r\n')
}
export function fromICS(text: string): Appointment[] {
  const calendar = new ICAL.Component(ICAL.parse(text))
  const rows = calendar.getAllSubcomponents('vevent').map((c) => {
    const get = (key: string) => String(c.getFirstPropertyValue(key) ?? '')
    const start = get('dtstart'),
      declared = get('dtend'),
      allDay = start.length === 10
    if (!start) throw Error('Kegiatan tidak memiliki waktu mulai.')
    const end = declared || (get('duration') ? new ICAL.Event(c).endDate.toString() : '')
    const zone = String(
      start.endsWith('Z') ? 'UTC' : (c.getFirstProperty('dtstart')?.getParameter('tzid') ?? todayZone),
    )
    const rule = Object.fromEntries(
      get('rrule')
        .split(';')
        .map((x) => x.split('=')),
    )
    if (
      rule.FREQ &&
      (!freq.includes(rule.FREQ) ||
        (rule.WKST && rule.WKST !== 'MO') ||
        (rule.COUNT && rule.UNTIL) ||
        Object.keys(rule).some(
          (k) => !['FREQ', 'INTERVAL', 'UNTIL', 'BYDAY', 'WKST', 'COUNT'].includes(k),
        ) ||
        (rule.BYDAY &&
          (rule.FREQ !== 'WEEKLY' || rule.BYDAY.split(',').some((d: string) => !days.includes(d)))))
    )
      throw Error('Pola RRULE tidak didukung untuk ' + get('summary'))
    let until = rule.UNTIL?.slice(0, 8).replace(/(....)(..)(..)/, '$1-$2-$3') ?? ''
    if (rule.UNTIL?.endsWith('Z')) {
      const utc = rule.UNTIL.replace(/^(....)(..)(..).(..)(..)(..)Z$/, '$1-$2-$3T$4:$5:$6Z')
      const local = wall(new Date(utc), zone)
      until =
        local.slice(11) < start.slice(11, 16) ? day(addDays(local.slice(0, 10), -1)) : local.slice(0, 10)
    }
    if (rule.COUNT) {
      const count = Number(rule.COUNT)
      if (
        !Number.isSafeInteger(count) ||
        count < 1 ||
        count > 10000 ||
        !Number.isInteger(Number(rule.INTERVAL ?? 1)) ||
        Number(rule.INTERVAL ?? 1) > 999 ||
        Number(rule.INTERVAL ?? 1) < 1
      )
        throw Error('Jumlah pengulangan ICS di luar rentang.')
      const iterator = ICAL.Recur.fromString(get('rrule')).iterator(new ICAL.Event(c).startDate)
      for (let i = 0; i < count; i++) {
        const d = iterator.next()
        if (!d) throw Error('Jumlah pengulangan tidak valid.')
        until = d.toString().slice(0, 10)
      }
    }
    const alerts = c
      .getAllSubcomponents('valarm')
      .map((a) => a.getFirstPropertyValue('trigger'))
      .map((x) => (x instanceof ICAL.Duration ? -x.toSeconds() / 60 : -1))
      .filter((x) => [0, 5, 10, 30, 60, 1440].includes(x))
    const parsed = schema.parse({
      kind: 'event',
      id: uid(),
      name: get('summary') || 'Kegiatan',
      start: allDay ? start + 'T00:00' : start.slice(0, 16),
      end: allDay
        ? (end || day(addDays(start, 1))) + 'T00:00'
        : end.slice(0, 16) || stamp(addHours(start.slice(0, 16), 1)),
      zone,
      allDay,
      color: get('x-ll-color') || '#16877a',
      category: get('categories'),
      location: get('location'),
      people: get('x-ll-people'),
      details: get('description'),
      link: get('url'),
      list: [],
      days: rule.BYDAY?.split(',').map((x: string) => days.indexOf(x)) ?? [],
      alerts,
      freq: frequencies[freq.indexOf(rule.FREQ ?? '')],
      interval: Number(rule.INTERVAL ?? 1),
      until,
      except: c
        .getAllProperties('exdate')
        .flatMap((p) =>
          p
            .getValues()
            .map((x) =>
              String(x).endsWith('Z')
                ? wall(new Date(String(x)), zone).slice(0, 10)
                : String(x).slice(0, 10),
            ),
        ),
    })
    if (parsed.kind !== 'event' || !validTime(parsed))
      throw Error('Zona waktu atau tanggal ICS tidak valid.')
    return parsed
  })
  if (!rows.length) throw Error('Tidak ada kegiatan dalam berkas.')
  return rows
}
