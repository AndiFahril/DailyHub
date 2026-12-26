import { expect, it } from 'vitest'
import { fixture } from './fixture'
import { fromICS, toICS } from '@dailyhub/shared/ics'
import { revise, scopes } from '@dailyhub/shared/domain/calendar'
import { sanitize } from '../src/domain/storage'
it('zona DST, RRULE, EXDATE, tumpang tindih dan batas agenda', async () => {
  const [meeting] = fromICS(
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      'SUMMARY:Rapat',
      'DTSTART;TZID=America/New_York:20260301T090000',
      'DTEND;TZID=America/New_York:20260301T100000',
      'RRULE:FREQ=WEEKLY;BYDAY=SU;COUNT=4',
      'EXDATE;TZID=America/New_York:20260315T090000',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n'),
  )
  expect(fromICS(toICS([meeting]))[0].except).toContain('2026-03-15')
  expect(() => sanitize({ ...meeting, start: '2026-03-08T02:15', end: '2026-03-08T04:00' })).toThrow()
  const { register, request, close } = await fixture()
  try {
    const { cookie } = await register()
    const second = { ...meeting, id: 'two', name: 'Briefing' }
    expect((await request('/api/changes', cookie, { rows: [meeting, second], revision: 0 })).code).toBe(
      200,
    )
    const path = '/api/calendar?from=2026-03-01&to='
    expect((await request(path + '2030-01-01', cookie)).code).toBe(400)
    const result = await request(path + '2026-03-31', cookie)
    expect(result.code).toBe(200)
    expect(result.body).toHaveLength(6)
    expect(result.body[0]).toMatchObject({ columns: 2, start: '2026-03-01T14:00:00.000Z' })
    expect(result.body[2].start).toBe('2026-03-08T13:00:00.000Z')
    const patch = revise(second, null, '2026-03-08', scopes[1], 'cut')
    expect((await request('/api/changes', cookie, { ...patch, revision: 1 })).code).toBe(200)
    expect((await request(path + '2026-03-31', cookie)).body).toHaveLength(4)
  } finally {
    await close()
  }
})
