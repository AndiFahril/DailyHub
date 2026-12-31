import { expect, it } from 'vitest'
import { group, repeatDefaults, type Appointment } from './schema'
import { dates } from './repeat'
import {
  expand,
  wall,
  instant,
  validTime,
  onDate,
  isMultiDay,
  spanSegments,
  overlaps,
  layout,
  schedule,
  revise,
  scopes,
  timing,
  snap,
  localRange,
} from './calendar'
import { day } from '../i18n'
import { fromICS, toICS } from '../ics'
const base: Appointment = {
  kind: 'event',
  id: 'x',
  name: 'Rapat, tim',
  start: '2024-02-29T09:00',
  end: '2024-02-29T10:00',
  zone: 'Asia/Makassar',
  days: [],
  allDay: false,
  color: '#123456',
  category: 'Tim',
  people: '',
  link: '',
  location: 'Bali',
  details: 'A\nB',
  list: [],
  alerts: [5, 60],
  ...repeatDefaults,
}
it('melewati tanggal kabisat yang tidak ada', () =>
  expect(dates({ ...base, freq: 'Tahunan' }, '2024-01-01', '2028-03-01')).toEqual([
    '2024-02-29',
    '2028-02-29',
  ]))
it('hari tertentu dengan kecuali dan sampai', () => {
  expect(
    dates(
      {
        ...base,
        freq: 'Mingguan',
        interval: 2,
        days: [4, 5],
        until: '2024-03-15',
        except: ['2024-03-01'],
      },
      '2024-02-01',
      '2024-05-01',
    ),
  ).toEqual(['2024-02-29', '2024-03-14', '2024-03-15'])
  expect(dates({ ...base, freq: 'Mingguan' }, '2024-03-01', '2024-03-07')).toEqual(['2024-03-07'])
  expect(dates(base, '2025-01-01', '2025-01-02')).toEqual([])
  expect(dates(base, '2020-01-01', '2020-01-02')).toEqual([])
})
it('jam lokal tetap saat DST dan jam hilang ditolak', () => {
  const zone = 'America/New_York'
  expect(wall(instant('2024-03-10T09:00', zone), 'UTC')).toBe('2024-03-10T13:00')
  const s = expand({ ...base, zone, freq: 'Harian' }, '2024-03-08', '2024-03-12')
  expect(+s[2].start - +s[1].start).toBe(23 * 3600000)
  expect(validTime({ ...base, start: '2024-03-10T02:30', end: '2024-03-10T03:30', zone })).toBe(false)
  expect(validTime(base)).toBe(true)
  expect(
    expand(
      { ...base, start: '2024-03-10T02:30', end: '2024-03-10T03:30', zone },
      '2024-03-10',
      '2024-03-10',
    ),
  ).toHaveLength(0)
})
it('mengelompokkan bentrok tanpa menyatukan batas yang bersentuhan', () => {
  const a = schedule(group([base]), '2024-02-28', '2024-03-01')[0],
    b = { ...a, start: a.end, end: new Date(+a.end + 3600000) }
  expect(overlaps(a, b)).toBe(false)
  expect(overlaps(a, a)).toBe(true)
  expect(layout([b, a, a]).map((x) => x.cols)).toEqual([2, 2, 1])
  expect(layout([a, b, { ...a, end: b.end }]).map((x) => x.col)).toEqual([0, 1, 1])
  expect(onDate([a], day(a.start))).toHaveLength(1)
  expect(timing(a, day(a.start)).start).toBe(a.start.getHours() * 60)
})
it('perubahan satu, lanjut, semua dan hapus', () => {
  const a = { ...base, freq: 'Harian' as const, except: ['2024-03-06'] }
  const run = (n: number, next: Appointment | null = a, d = '2024-03-05') =>
    revise(a, next, d, scopes[n], 'new')
  expect(run(0).rows[0].except).toContain('2024-03-05')
  expect(run(0, null).rows).toHaveLength(1)
  expect(run(1).rows[0].until).toBe('2024-03-04')
  expect(run(1, null, '2024-02-29').remove).toEqual(['x'])
  expect(run(2).rows[0].id).toBe('x')
  expect(run(2, null).remove).toHaveLength(1)
})
it('seluruh hari lintas tengah malam dan snap', () => {
  const s = expand(
    { ...base, allDay: true, start: '2024-02-29T00:00', end: '2024-03-02T00:00' },
    '2024-03-01',
    '2024-03-01',
  )[0]
  expect(timing(s, '2024-03-01')).toEqual({ start: 0, end: 1440 })
  expect(snap(14, 5)).toBe(15)
  expect(snap(7, 15)).toBe(0)
  expect(localRange('2024-02-29', 1435, 1440).end).toBe('2024-03-01T00:00')
})
it('ICS mempertahankan waktu, pengulangan, pengingat dan pengecualian', () => {
  const x = {
    ...base,
    freq: 'Mingguan' as const,
    days: [1, 3],
    until: '2024-04-01',
    except: ['2024-03-11'],
  }
  const y = fromICS(toICS([x]))[0]
  expect({ ...y, id: x.id }).toEqual(x)
})
it('impor COUNT, UTC dan ekspor tanggal akhir zona Amerika', () => {
  const text =
    'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nSUMMARY:Demo\r\nDTSTART:20240131T180000Z\r\nDTEND:20240131T190000Z\r\nRRULE:FREQ=MONTHLY;COUNT=3\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n'
  const s = fromICS(text)[0]
  expect(s.until).toBe('2024-05-31')
  expect(s.zone).toBe('UTC')
  expect(fromICS(toICS([{ ...s, zone: 'America/New_York' }]))[0].until).toBe('2024-05-31')
})
it('memasukkan keuangan yang belum lunas dan mengabaikan tagihan lunas', () => {
  const debt = {
    id: 'debt',
    name: 'Cicilan',
    kind: 'debt' as const,
    type: 'Hutang' as const,
    due: '2024-02-29',
    amount: 250000,
    payments: [],
  }
  const recurring = {
    kind: 'tx' as const,
    type: 'Pengeluaran' as const,
    id: 'x',
    name: 'Sewa',
    wallet: 'kas',
    category: 'hunian',
    amount: 20000,
    start: '2024-01-29T08:15',
    memo: '',
    tags: [],
    photo: '',
    to: '',
    sub: '',
    posted: [],
    ...repeatDefaults,
    freq: 'Bulanan' as const,
  }
  const slots = schedule(
    group([
      debt,
      recurring,
      { ...debt, id: 'paid', payments: [{ amount: 250000, note: '', date: '2024-02-01' }] },
    ]),
    '2024-02-29',
    '2024-03-01',
  )
  expect(slots.map((s) => s.row.id)).toEqual(['x', 'debt'])
  expect(slots[0].alerts).toContain(30)
})
it('mengenali jam ambigu saat DST berakhir tanpa menggeser jam dinding', () => {
  const zone = 'America/New_York'
  const s = expand(
    { ...base, start: '2024-11-01T09:00', end: '2024-11-01T10:00', zone, freq: 'Harian' },
    '2024-11-02',
    '2024-11-03',
  )
  expect(+s[1].start - +s[0].start).toBe(25 * 3600000)
  expect(wall(instant('2024-11-03T01:30', zone), zone)).toBe('2024-11-03T01:30')
})
it('menyatukan bar multi-hari lintas minggu pada jalur vertikal yang rapi', () => {
  const week1 = [
    '2026-03-30',
    '2026-03-31',
    '2026-04-01',
    '2026-04-02',
    '2026-04-03',
    '2026-04-04',
    '2026-04-05',
  ]
  const week2 = [
    '2026-04-06',
    '2026-04-07',
    '2026-04-08',
    '2026-04-09',
    '2026-04-10',
    '2026-04-11',
    '2026-04-12',
  ]
  const slots = schedule(
    group([
      {
        ...base,
        id: 'meet',
        name: 'meet',
        start: '2026-04-01T03:00',
        end: '2026-04-06T03:00',
        allDay: false,
      },
      {
        ...base,
        id: 'conf',
        name: 'Konferensi',
        start: '2026-04-02T00:00',
        end: '2026-04-05T00:00',
        allDay: true,
      },
      {
        ...base,
        id: 'late',
        name: 'Lembur',
        start: '2026-04-01T22:00',
        end: '2026-04-02T00:00',
        allDay: false,
      },
    ]),
    week1[0],
    week2[6],
  )
  const late = slots.find((s) => s.row.id === 'late')!
  expect(isMultiDay(late)).toBe(false)
  const s1 = spanSegments(slots, week1)
  expect(s1.map((x) => [x.slot.row.id, x.startCol, x.span, x.lane, x.startsHere, x.endsHere])).toEqual([
    ['meet', 2, 5, 0, true, false],
    ['conf', 3, 3, 1, true, true],
    ['late', 2, 1, 1, true, true],
  ])
  const s2 = spanSegments(slots, week2)
  expect(s2.map((x) => [x.slot.row.id, x.startCol, x.span, x.lane, x.startsHere, x.endsHere])).toEqual([
    ['meet', 0, 1, 0, false, true],
  ])
})
