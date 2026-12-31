import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { addDays, addMinutes, startOfDay } from '@dailyhub/shared/domain/civil'
import { Wallet } from 'lucide-react'
import { day, fmt, stamp } from '@dailyhub/shared/i18n'
import {
  isMultiDay,
  layout,
  localRange,
  onDate,
  snap,
  spanSegments,
  timing,
  wall,
  type Slot,
  type SpanSegment,
} from '@dailyhub/shared/domain/calendar'
import { type Task } from '@dailyhub/shared/domain/schema'
import { moveRows, open, edit, useLedger } from '../../data/store'
const hourHeight = 84
type Gesture = {
  mode: 'create' | 'move' | 'resize'
  slot?: Slot
  offset: number
  anchor: number
  sourceDate: string
  date: string
  a: number
  b: number
  x: number
  y: number
  moved: boolean
}
export function blockTask(t: Task, d: string, m: number) {
  const a = addMinutes(startOfDay(d), m)
  open({ kind: 'event', start: stamp(a), end: stamp(addMinutes(a, t.estimate || 30)), task: t.id })
}
export function SpanBar({ seg, row }: { seg: SpanSegment; row: number }) {
  const { slot, startCol, span, startsHere, endsHere, multi } = seg
  return (
    <button
      type="button"
      className={
        'month-bar' +
        (multi ? ' is-span' : '') +
        (startsHere ? ' starts-here' : '') +
        (endsHere ? ' ends-here' : '')
      }
      title={slot.row.name}
      style={{
        gridColumn: `${startCol + 1} / span ${span}`,
        gridRow: row,
        borderColor: slot.color,
        backgroundColor:
          'color-mix(in srgb,' + slot.color + (multi ? ' 22%' : ' 16%') + ',var(--bg-surface))',
      }}
      onClick={() => edit(slot.row, slot.occ)}
    >
      {slot.row.kind !== 'event' && <Wallet size={13} />}
      {!slot.all && startsHere && <span className="bar-time">{fmt(slot.start, 'HH:mm')}</span>}
      <span className="bar-title">{slot.row.name}</span>
    </button>
  )
}
export default function Grid({ days, slots }: { days: string[]; slots: Slot[] }) {
  const { prefs, data } = useLedger(),
    step = prefs.snap
  const [gesture, set] = useState<Gesture>(),
    [dayRange, setDayRange] = useState<{ start: string; end: string } | null>(null),
    ref = useRef<HTMLDivElement>(null),
    lastHeadTap = useRef<{ d: string; at: number } | null>(null),
    lastSlotTap = useRef<{ d: string; m: number; at: number } | null>(null)
  useEffect(() => {
    if (!dayRange) return
    const moveRange = (e: globalThis.PointerEvent) => {
      const hit = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('[data-day-head]')?.dataset.dayHead
      if (hit && hit !== dayRange.end) setDayRange((prev) => (prev ? { ...prev, end: hit } : null))
    }
    const done = () => {
      const a = dayRange.start <= dayRange.end ? dayRange.start : dayRange.end
      const b = dayRange.start <= dayRange.end ? dayRange.end : dayRange.start
      setDayRange(null)
      if (a !== b) {
        lastHeadTap.current = null
        open({ kind: 'event', start: a + 'T00:00', end: day(addDays(b, 1)) + 'T00:00' })
      } else {
        const now = Date.now()
        if (lastHeadTap.current && lastHeadTap.current.d === a && now - lastHeadTap.current.at <= 360) {
          lastHeadTap.current = null
          open({ kind: 'event', start: a + 'T00:00', end: day(addDays(a, 1)) + 'T00:00' })
        } else {
          lastHeadTap.current = { d: a, at: now }
        }
      }
    }
    const cancelRange = () => setDayRange(null)
    window.addEventListener('pointermove', moveRange)
    window.addEventListener('pointerup', done, { once: true })
    window.addEventListener('pointercancel', cancelRange, { once: true })
    return () => {
      window.removeEventListener('pointermove', moveRange)
      window.removeEventListener('pointerup', done)
      window.removeEventListener('pointercancel', cancelRange)
    }
  }, [dayRange])
  const todayStr = day()
  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = hourHeight * 7
  }, [])
  function yToMinute(el: HTMLElement, y: number) {
    return snap(((y - el.getBoundingClientRect().top) * 60) / hourHeight, step)
  }
  const hold = useRef(0)
  function startDrag(e: PointerEvent<HTMLDivElement>, date: string, mode: Gesture['mode'], slot?: Slot) {
    if (e.button !== 0 || !e.isPrimary) return
    e.stopPropagation()
    hold.current = e.pointerType === 'touch' ? Date.now() + 220 : 0
    const col = e.currentTarget.closest<HTMLElement>('.time-col')!
    col.setPointerCapture(e.pointerId)
    const m = Math.min(1440 - step, yToMinute(col, e.clientY))
    const anchor = slot ? timing(slot, date).start : m
    set({
      mode,
      sourceDate: date,
      date,
      slot,
      offset: mode === 'resize' && slot ? timing(slot, date).end : m - anchor,
      anchor,
      a: anchor,
      b: slot ? timing(slot, date).end : Math.min(m + 60, 1440),
      x: e.clientX,
      y: e.clientY,
      moved: false,
    })
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!gesture || Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 4) return
    if (Date.now() < hold.current) {
      set(undefined)
      return
    }
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.time-col')
    const m = yToMinute(e.currentTarget, e.clientY)
    const { anchor, mode } = gesture
    let a = anchor,
      b = m,
      date = gesture.date
    if (mode === 'move') {
      date = target?.dataset.date ?? date
      const length = gesture.b - gesture.a
      a = Math.max(0, Math.min(1440 - length, m - gesture.offset))
      b = a + length
    } else if (mode === 'create') {
      a = Math.min(m, anchor)
      b = Math.max(a + step, anchor, m)
    } else
      b = Math.max(
        anchor + step,
        snap(gesture.offset + ((e.clientY - gesture.y) * 60) / hourHeight, step),
      )
    set({ ...gesture, date, a, b, moved: true })
  }
  function finish() {
    if (!gesture) return
    set(undefined)
    const { slot, date, a, b, moved } = gesture,
      range = localRange(date, a, b)
    if (!slot) {
      if (moved) {
        lastSlotTap.current = null
        return open({ kind: 'event', ...range })
      }
      const now = Date.now()
      if (
        lastSlotTap.current &&
        lastSlotTap.current.d === date &&
        Math.abs(lastSlotTap.current.m - a) <= 30 &&
        now - lastSlotTap.current.at <= 360
      ) {
        lastSlotTap.current = null
        return open({ kind: 'event', ...range })
      }
      lastSlotTap.current = { d: date, m: a, at: now }
      return
    }
    const r = slot.row
    if (!moved || r.kind !== 'event') return edit(r, slot.occ)
    if (day(slot.start) !== day(new Date(+slot.end - 1))) {
      const shifted = new Date(range.start)
      const delta =
        +shifted - +new Date(localRange(gesture.sourceDate, gesture.anchor, gesture.anchor).start)
      const left =
        gesture.mode === 'move' ? wall(new Date(+slot.start + delta), r.zone) : wall(slot.start, r.zone)
      const right =
        gesture.mode === 'move'
          ? wall(new Date(+slot.end + delta), r.zone)
          : wall(new Date(range.end), r.zone)
      return open({ kind: 'event', row: r, occ: slot.occ, start: left, end: right })
    }
    const next = {
      ...r,
      start: wall(new Date(range.start), r.zone),
      end: wall(new Date(range.end), r.zone),
    }
    if (r.freq !== 'Tidak')
      return open({ kind: 'event', row: r, occ: slot.occ, start: next.start, end: next.end })
    void moveRows([next])
  }
  function keyMove(e: React.KeyboardEvent, slot: Slot, date: string) {
    if (slot.row.kind !== 'event') return
    if (e.key === 'Escape' && gesture) {
      e.preventDefault()
      set(undefined)
      return
    }
    if (gesture?.slot?.row.id === slot.row.id && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      finish()
      return
    }
    if (!e.altKey || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    e.stopPropagation()
    const g = gesture?.slot?.row.id === slot.row.id ? gesture : undefined
    const { start, end } = timing(slot, date)
    const delta = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
    const horizontal = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    const next = days[days.indexOf(g?.date ?? date) + horizontal]
    if (!next) return
    const a = (g?.a ?? start) + (e.shiftKey ? 0 : delta),
      b = (g?.b ?? end) + delta
    if (a < 0 || b > 1440 || b <= a) return
    set({
      date: next,
      sourceDate: date,
      a,
      b,
      slot,
      moved: true,
      anchor: start,
      offset: 0,
      x: 0,
      y: 0,
      mode: e.shiftKey ? 'resize' : 'move',
    })
  }
  const bannerSegs = spanSegments(
    slots.filter((s) => s.all || isMultiDay(s)),
    days,
  )
  return (
    <div className="time-scroll" ref={ref}>
      <div
        className="time-grid"
        style={
          {
            minWidth: days.length * 124 + 64,
            gridTemplateColumns: '60px repeat(' + days.length + ', minmax(0,1fr))',
            '--hour': hourHeight + 'px',
          } as React.CSSProperties
        }
      >
        <div className="day-head">Jam</div>
        {days.map((d) => {
          const rA = dayRange ? (dayRange.start <= dayRange.end ? dayRange.start : dayRange.end) : ''
          const rB = dayRange ? (dayRange.start <= dayRange.end ? dayRange.end : dayRange.start) : ''
          const picked = !!dayRange && d >= rA && d <= rB
          return (
            <div
              className={
                'day-head ' + (d === todayStr ? 'is-today ' : '') + (picked ? 'range-pick' : '')
              }
              key={d}
              data-day-head={d}
              onPointerDown={(e) => {
                if (e.button !== 0 || (e.target as HTMLElement).closest('.month-bar')) return
                setDayRange({ start: d, end: d })
              }}
              onPointerEnter={() => {
                if (dayRange) setDayRange((prev) => (prev ? { ...prev, end: d } : null))
              }}
            >
              <b className={d === todayStr ? 'positive' : ''}>{fmt(d, 'EEE d')}</b>
            </div>
          )
        })}
        {bannerSegs.length > 0 && (
          <>
            <div className="allday-gutter">Seharian</div>
            <div
              className="allday-band"
              style={{
                gridColumn: '2 / -1',
                gridTemplateColumns: 'repeat(' + days.length + ', minmax(0,1fr))',
              }}
            >
              {bannerSegs.map((seg) => (
                <SpanBar
                  key={seg.slot.row.id + seg.slot.occ + '-' + seg.startCol}
                  seg={seg}
                  row={seg.lane + 1}
                />
              ))}
            </div>
          </>
        )}
        <div>
          {Array.from({ length: 24 }, (_, i) => (
            <div key={i} className="hour">
              {String(i).padStart(2, '0')}:00
            </div>
          ))}
        </div>
        {days.map((d) => (
          <div
            className="time-col"
            key={d}
            data-date={d}
            onPointerDown={(e) => startDrag(e, d, 'create')}
            onPointerMove={move}
            onPointerUp={finish}
            onPointerCancel={() => set(undefined)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const task = data.task.find((x) => x.id === e.dataTransfer.getData('text/plain'))
              if (task) blockTask(task, d, Math.min(1440 - step, yToMinute(e.currentTarget, e.clientY)))
            }}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <button
                key={i}
                type="button"
                className="hour-target"
                aria-label={'Buat kegiatan ' + d + ' jam ' + i}
                onClick={(e) => {
                  if (e.detail === 0) open({ kind: 'event', ...localRange(d, i * 60, i * 60 + 60) })
                }}
              />
            ))}
            {layout(onDate(slots, d).filter((s) => !s.all && !isMultiDay(s))).map(
              ({ slot: s, col, cols }) => {
                const { start, end } = timing(s, d)
                return (
                  <div
                    key={s.row.id + s.occ}
                    className="time-block"
                    style={{
                      top: (start * hourHeight) / 60,
                      height: Math.max(7, ((end - start) * hourHeight) / 60 - 1),
                      width: 'calc(' + 100 / cols + '% - 3px)',
                      left: (col * 100) / cols + '%',
                      borderColor: s.color,
                      background: 'color-mix(in srgb,' + s.color + ' 18%,var(--bg-surface))',
                    }}
                    onPointerDown={(e) => startDrag(e, d, 'move', s)}
                  >
                    <button
                      title={s.row.name}
                      onKeyDown={(e) => keyMove(e, s, d)}
                      aria-description="Alt dan panah untuk menggeser. Tambahkan Shift untuk mengubah durasi. Enter untuk menyimpan, Escape untuk batal."
                      onClick={(e) => {
                        if (e.detail === 0) edit(s.row, s.occ)
                      }}
                    >
                      {s.row.kind !== 'event' && <Wallet size={14} />} {s.row.name}
                      <small>
                        {fmt(s.start, 'HH:mm')} – {fmt(s.end, 'HH:mm')}
                      </small>
                    </button>
                    {s.row.kind === 'event' && (
                      <div
                        className="resize"
                        title="Ubah durasi"
                        onPointerDown={(e) => startDrag(e, d, 'resize', s)}
                      />
                    )}
                  </div>
                )
              },
            )}
            {d === todayStr && (
              <div
                className="now-line"
                aria-hidden="true"
                style={{ top: (nowMinutes * hourHeight) / 60 }}
              />
            )}
            {gesture?.date === d && (
              <div
                className="ghost"
                role="status"
                style={{
                  top: (gesture.a * hourHeight) / 60,
                  height: ((gesture.b - gesture.a) * hourHeight) / 60,
                }}
              >
                {localRange(d, gesture.a, gesture.b).start.slice(11)} –{' '}
                {localRange(d, gesture.a, gesture.b).end.slice(11)}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
