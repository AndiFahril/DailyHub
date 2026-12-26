import { type Row, schema } from '@dailyhub/shared/domain/schema'
import { validTime } from '@dailyhub/shared/domain/calendar'
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz'
import clean from 'sanitize-html'
import { bad } from '../errors'
export function sanitize(r: Row): Row {
  if (r.kind === 'event' && !r.allDay && !validTime(r))
    throw bad('Waktu kegiatan tidak valid di zona tersebut.')
  if (r.kind === 'tx' && r.photo) {
    const [mime, raw] = r.photo.split(',')
    const bytes = Buffer.from(raw, 'base64')
    const sig = bytes.subarray(0, 12).toString('hex')
    const matches =
      mime === 'data:image/png;base64'
        ? sig.startsWith('89504e470d0a1a0a')
        : mime === 'data:image/jpeg;base64'
          ? sig.startsWith('ffd8ff')
          : sig.startsWith('52494646') && sig.slice(16) === '57454250'
    if (!matches || bytes.length > 5000000) throw bad('Foto struk harus gambar asli sampai 5 MB.')
  }
  if (r.kind !== 'note') return r
  return {
    ...r,
    html: clean(r.html, {
      allowedTags: [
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
      allowedSchemes: ['https', 'http'],
      allowProtocolRelative: false,
      allowedAttributes: {
        a: ['href', 'rel'],
        li: ['data-type', 'data-checked'],
        ul: ['data-type'],
        td: ['colspan', 'rowspan'],
        th: ['colspan', 'rowspan'],
      },
    }),
  }
}
export function encode(row: Row, zone: string) {
  const timed = row.kind === 'tx' || (row.kind === 'event' && !row.allDay)
  const tz = row.kind === 'event' ? row.zone : zone
  return JSON.stringify({ tz, timed, row }, (key, value: unknown) => {
    if (typeof value === 'number' && (key === 'opening' || key === 'amount'))
      return Math.round(value * 100)
    if (timed && typeof value === 'string' && (key === 'start' || key === 'end')) {
      const utc = fromZonedTime(value, tz)
      if (formatInTimeZone(utc, tz, "yyyy-MM-dd'T'HH:mm") !== value)
        throw bad('Waktu tidak berlaku dalam zona pengguna.')
      return utc.toISOString()
    }
    return value
  })
}
export function decode(payload: string) {
  const parsed: unknown = JSON.parse(payload, (k, v: unknown) =>
    typeof v === 'number' && (k === 'amount' || k === 'opening') ? v / 100 : v,
  )
  const { tz, timed, row } = parsed as { tz: string; timed: boolean; row: Record<string, unknown> }
  if (timed)
    for (const k of ['start', 'end'])
      if (typeof row[k] === 'string') row[k] = formatInTimeZone(row[k], tz, "yyyy-MM-dd'T'HH:mm")
  return schema.parse(row)
}
export function searchable(row: Row) {
  return Object.entries(row)
    .filter(([key]) => !['photo', 'id', 'posted', 'except'].includes(key))
    .map(([, v]) => (typeof v === 'string' ? v : JSON.stringify(v)))
    .join(' ')
    .replace(/<[^>]*>/g, ' ')
    .toLowerCase()
}
