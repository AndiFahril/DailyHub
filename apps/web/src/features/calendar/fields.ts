import { type Appointment, todayZone } from '@dailyhub/shared/domain/schema'
import { stamp, day } from '@dailyhub/shared/i18n'
import { addDays, differenceInCalendarDays } from '@dailyhub/shared/domain/civil'
export const weekday = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
export const alarmOptions = [0, 5, 10, 30, 60, 1440] as const
export const zones = [
  ...new Set([
    todayZone,
    'Asia/Jakarta',
    'Asia/Makassar',
    'Asia/Jayapura',
    'UTC',
    ...Intl.supportedValuesOf('timeZone'),
  ]),
]
export function rounded() {
  const d = new Date()
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5)
  return stamp(d)
}
export function occurrence(e: Appointment, date: string) {
  return {
    start: date + e.start.slice(10),
    end: day(addDays(date, differenceInCalendarDays(e.end, e.start))) + e.end.slice(10),
  }
}
