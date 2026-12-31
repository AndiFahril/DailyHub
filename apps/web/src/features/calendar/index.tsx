import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  startOfMonth,
  startOfWeek,
} from '@dailyhub/shared/domain/civil'
import { ChevronLeft, ChevronRight, GripVertical, ListChecks } from 'lucide-react'
import { day, fmt } from '@dailyhub/shared/i18n'
import { configure, open, useLedger, useUI } from '../../data/store'
import { schedule, spanSegments, type Slot } from '@dailyhub/shared/domain/calendar'
import { Button, Empty, IconButton, PageTitle, Tabs, Select, History } from '../../components/ui/kit'
import Grid, { blockTask, SpanBar } from './Grid'
import { Timeline } from './Timeline'
import { AgendaLine } from './Agenda'
import './calendar.css'

const views = ['Bulan', 'Minggu', 'Hari', 'Agenda', 'Linimasa'] as const

export default function Calendar() {
  const { prefs, data } = useLedger(),
    [cursor, set] = useState(new Date()),
    [view, choose] = useState<(typeof views)[number]>('Bulan'),
    [tasks, show] = useState(false),
    [dragRange, setDragRange] = useState<{ start: string; end: string } | null>(null)
  const lastDayTap = useRef<{ d: string; at: number } | null>(null)
  const nav = useCallback(
    (delta: number) =>
      set((d) =>
        view === 'Bulan'
          ? addMonths(d, delta)
          : addDays(d, delta * (view === 'Minggu' ? 7 : view === 'Agenda' ? 30 : 1)),
      ),
    [view],
  )
  const create = useCallback((d = day(cursor)) => open({ kind: 'event', start: d + 'T09:00' }), [cursor])
  useEffect(() => {
    if (!dragRange) return
    const moveRange = (e: PointerEvent) => {
      const hit = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>('[data-month-day]')?.dataset.monthDay
      if (hit && hit !== dragRange.end) setDragRange((prev) => (prev ? { ...prev, end: hit } : null))
    }
    const finishRange = () => {
      const a = dragRange.start <= dragRange.end ? dragRange.start : dragRange.end
      const b = dragRange.start <= dragRange.end ? dragRange.end : dragRange.start
      setDragRange(null)
      if (a !== b) {
        lastDayTap.current = null
        open({ kind: 'event', start: a + 'T00:00', end: day(addDays(b, 1)) + 'T00:00' })
      } else {
        const now = Date.now()
        if (lastDayTap.current && lastDayTap.current.d === a && now - lastDayTap.current.at <= 360) {
          lastDayTap.current = null
          create(a)
        } else {
          lastDayTap.current = { d: a, at: now }
        }
      }
    }
    const cancelRange = () => setDragRange(null)
    window.addEventListener('pointermove', moveRange)
    window.addEventListener('pointerup', finishRange, { once: true })
    window.addEventListener('pointercancel', cancelRange, { once: true })
    return () => {
      window.removeEventListener('pointermove', moveRange)
      window.removeEventListener('pointerup', finishRange)
      window.removeEventListener('pointercancel', cancelRange)
    }
  }, [dragRange, create])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        useUI.getState().view ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        (e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')
      )
        return
      switch (e.key.toLowerCase()) {
        case 'n':
          create()
          break
        case 't':
          set(new Date())
          break
        case 'arrowleft':
          nav(-1)
          break
        case 'arrowright':
          nav(1)
          break
        default:
          if (/^[1-5]$/.test(e.key)) choose(views[Number(e.key) - 1])
          else return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [nav, create])

  const options = { weekStartsOn: 1 } as const
  const start =
    view === 'Bulan'
      ? startOfWeek(startOfMonth(cursor), options)
      : view === 'Minggu'
        ? startOfWeek(cursor, options)
        : cursor
  const end =
    view === 'Bulan'
      ? endOfWeek(endOfMonth(cursor), options)
      : view === 'Minggu'
        ? addDays(start, 6)
        : view === 'Agenda'
          ? addDays(cursor, 29)
          : cursor
  const from = day(start),
    to = day(end),
    today = day()
  const days = eachDayOfInterval({ start, end }).map((d) => day(d))
  const weeks = useMemo(() => {
    const out: string[][] = []
    for (let i = 0; i < days.length; i += 7) out.push(days.slice(i, i + 7))
    return out
  }, [days])
  const slots = useMemo(() => schedule(data, from, to), [data, from, to])
  const available = data.task.filter((t) => !t.archived && !t.deleted && t.status !== 'Done')

  const agendaGroups = useMemo(() => {
    if (view !== 'Agenda') return []
    const map = new Map<string, Slot[]>()
    for (const s of slots) {
      const k = day(s.start)
      const list = map.get(k) ?? []
      list.push(s)
      map.set(k, list)
    }
    return Array.from(map.entries())
  }, [slots, view])

  return (
    <>
      <PageTitle
        title="Kalender"
        detail={'Zona lokal · ' + Intl.DateTimeFormat().resolvedOptions().timeZone}
      >
        <Button className="primary" aria-pressed={tasks} onClick={() => show(!tasks)}>
          <ListChecks />
          Blok tugas
        </Button>
      </PageTitle>
      <section className="panel calendar stack">
        <div className="between wrap calendar-bar">
          <div className="row wrap calendar-nav">
            <Button onClick={() => set(new Date())}>Hari ini</Button>
            <IconButton label="Sebelumnya" onClick={() => nav(-1)}>
              <ChevronLeft />
            </IconButton>
            <IconButton label="Berikutnya" onClick={() => nav(1)}>
              <ChevronRight />
            </IconButton>
            <h2>
              {view === 'Bulan'
                ? fmt(cursor, 'MMMM yyyy')
                : from === to
                  ? fmt(cursor, 'd MMMM yyyy')
                  : fmt(start, 'd MMM') + ' – ' + fmt(end, 'd MMM yyyy')}
            </h2>
          </div>
          {(view === 'Minggu' || view === 'Hari') && (
            <div className="row wrap calendar-bar-right">
              <div className="calendar-snap">
                <Select
                  label=""
                  aria-label="Presisi waktu"
                  value={prefs.snap}
                  onChange={(e) => configure({ snap: e.target.value === '5' ? 5 : 15 })}
                >
                  <option value="5">Presisi: 5 mnt</option>
                  <option value="15">Presisi: 15 mnt</option>
                </Select>
              </div>
            </div>
          )}
        </div>
        <div className="calendar-views">
          <Tabs items={views} value={view} onChange={choose} />
        </div>

        <div className={'calendar-workspace' + (tasks ? ' has-rail' : '')}>
          <div className="calendar-main">
            {view === 'Bulan' ? (
              <div className="month">
                <div className="month-head">
                  {days.slice(0, 7).map((d) => (
                    <b key={d}>{fmt(d, 'EEE')}</b>
                  ))}
                </div>
                {weeks.map((week) => {
                  const maxLanes = 3
                  const segs = spanSegments(slots, week)
                  const visible = segs.filter((s) => s.lane < maxLanes)
                  const overflow = week.map(
                    (_, ci) =>
                      segs.filter((s) => s.lane >= maxLanes && ci >= s.startCol && ci <= s.endCol)
                        .length,
                  )
                  const rangeA = dragRange
                    ? dragRange.start <= dragRange.end
                      ? dragRange.start
                      : dragRange.end
                    : ''
                  const rangeB = dragRange
                    ? dragRange.start <= dragRange.end
                      ? dragRange.end
                      : dragRange.start
                    : ''
                  return (
                    <div className="month-week" key={week[0]}>
                      <div className="month-week-bg">
                        {week.map((d) => {
                          const inRange = !!dragRange && d >= rangeA && d <= rangeB
                          return (
                            <div
                              className={
                                'date-cell ' +
                                (new Date(d + 'T00:00').getMonth() !== cursor.getMonth()
                                  ? 'muted-cell '
                                  : '') +
                                (d === today ? 'is-today ' : '') +
                                (inRange ? 'range-pick' : '')
                              }
                              key={d}
                              data-month-day={d}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => {
                                e.preventDefault()
                                const t = available.find(
                                  (t) => t.id === e.dataTransfer.getData('text/plain'),
                                )
                                if (t) blockTask(t, d, 540)
                              }}
                              onPointerDown={(e) => {
                                if (e.button !== 0) return
                                setDragRange({ start: d, end: d })
                              }}
                              onPointerEnter={() => {
                                if (dragRange)
                                  setDragRange((prev) => (prev ? { ...prev, end: d } : null))
                              }}
                            />
                          )
                        })}
                      </div>
                      <div className="month-week-content">
                        {week.map((d, ci) => {
                          const isToday = d === today
                          return (
                            <div
                              className={
                                'date-cell-head' +
                                (new Date(d + 'T00:00').getMonth() !== cursor.getMonth()
                                  ? ' muted-head'
                                  : '')
                              }
                              key={d}
                              style={{ gridColumn: ci + 1, gridRow: 1 }}
                            >
                              <button
                                className={'date-num' + (isToday ? ' today' : '')}
                                onDoubleClick={() => create(d)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault()
                                    create(d)
                                  }
                                }}
                                aria-label={fmt(d, 'd MMMM yyyy') + ' · Klik 2x untuk tambah kegiatan'}
                              >
                                {Number(d.slice(-2))}
                              </button>
                              {isToday && <span className="date-today-tag">Hari ini</span>}
                            </div>
                          )
                        })}
                        {visible.map((seg) => (
                          <SpanBar
                            key={seg.slot.row.id + seg.slot.occ + '-' + week[0]}
                            seg={seg}
                            row={seg.lane + 2}
                          />
                        ))}
                        {overflow.map((count, ci) =>
                          count > 0 ? (
                            <button
                              key={week[ci] + '-more'}
                              className="more-chip"
                              style={{ gridColumn: ci + 1, gridRow: maxLanes + 2 }}
                              onClick={() => {
                                set(new Date(week[ci] + 'T12:00'))
                                choose('Hari')
                              }}
                            >
                              +{count} lagi
                            </button>
                          ) : null,
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : view === 'Agenda' ? (
              agendaGroups.length ? (
                <div className="agenda-groups">
                  {agendaGroups.map(([dateKey, groupSlots]) => {
                    const isToday = dateKey === today
                    return (
                      <section className="agenda-group" key={dateKey}>
                        <div className="between agenda-group-head">
                          <h3 className={isToday ? 'today-heading' : ''}>
                            {fmt(dateKey, 'EEEE, d MMMM yyyy')}
                            {isToday && <span className="pill">Hari ini</span>}
                          </h3>
                          <small>{groupSlots.length} acara</small>
                        </div>
                        {groupSlots.map((s) => (
                          <AgendaLine key={s.row.id + s.occ} slot={s} />
                        ))}
                      </section>
                    )
                  })}
                </div>
              ) : (
                <Empty
                  action={
                    <button className="text-action" onClick={() => create()}>
                      Tambah kegiatan
                    </button>
                  }
                >
                  Tidak ada agenda 30 hari ke depan.
                </Empty>
              )
            ) : view === 'Linimasa' ? (
              <Timeline date={from} slots={slots} />
            ) : (
              <Grid days={days} slots={slots} />
            )}
          </div>

          {tasks && (
            <aside className="task-rail" aria-label="Daftar tugas untuk diblok">
              <div className="between task-rail-head">
                <h3>Blok tugas</h3>
                <span className="pill">{available.length} tugas</span>
              </div>
              <p>Seret tugas ke tanggal atau slot jam, atau klik untuk menjadwalkan.</p>
              {available.length ? (
                <div className="task-rail-list">
                  {available.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className="task-block-btn"
                      aria-label={t.name}
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', t.id)}
                      onClick={() => blockTask(t, day(cursor), 540)}
                    >
                      <GripVertical size={14} aria-hidden="true" />
                      <span className="task-block-name">{t.name}</span>
                      {t.estimate > 0 && <span className="task-block-est">{t.estimate}m</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <Empty
                  action={
                    <button className="text-action" onClick={() => open({ kind: 'task' })}>
                      Tambah tugas
                    </button>
                  }
                >
                  Belum ada tugas aktif.
                </Empty>
              )}
            </aside>
          )}
        </div>

        <div className="between wrap calendar-foot">
          <History />
          <div className="calendar-hints" aria-hidden="true">
            <span>
              <kbd>T</kbd> Hari ini
            </span>
            <span>
              <kbd>←</kbd> / <kbd>→</kbd> Geser rentang
            </span>
            <span>
              <kbd>1–5</kbd> Tampilan
            </span>
            <span>
              <kbd>N</kbd> Acara baru
            </span>
          </div>
        </div>
      </section>
    </>
  )
}
