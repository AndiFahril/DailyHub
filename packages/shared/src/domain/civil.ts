import * as dates from 'date-fns'
// Never parse a civil date such as 2026-03-01 as midnight UTC.
type Civil = Date | string | number
const local = (v: Civil) => (typeof v === 'string' ? dates.parseISO(v) : v)
const shift = (f: (date: Date | number, amount: number) => Date) => (date: Civil, amount: number) =>
  f(local(date), amount)
export const addDays = shift(dates.addDays),
  addMonths = shift(dates.addMonths),
  addYears = shift(dates.addYears),
  subDays = shift(dates.subDays)
export const startOfWeek = (date: Civil, opts: dates.StartOfWeekOptions) =>
  dates.startOfWeek(local(date), opts)
export const startOfYear = (date: Civil) => dates.startOfYear(local(date))
export const startOfMonth = (date: Civil) => dates.startOfMonth(local(date))
export const startOfDay = (date: Civil) => dates.startOfDay(local(date))
export const differenceInCalendarDays = (x: Civil, y: Civil) =>
  dates.differenceInCalendarDays(local(x), local(y))
const interval =
  (f: (r: { start: Date | number; end: Date | number }) => Date[]) =>
  (range: { start: Civil; end: Civil }) =>
    f({ start: local(range.start), end: local(range.end) })
export const eachDayOfInterval = interval(dates.eachDayOfInterval),
  eachMonthOfInterval = interval(dates.eachMonthOfInterval)
export {
  addMinutes,
  addHours,
  getDaysInMonth,
  getDate,
  differenceInCalendarMonths,
  format,
  parseISO,
  endOfWeek,
  endOfMonth,
} from 'date-fns'
