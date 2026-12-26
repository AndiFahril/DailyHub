import { useEffect, useRef } from 'react'
import { type Slot, timing, localRange } from '@dailyhub/shared/domain/calendar'
import { open, useLedger } from '../../data/store'
import { AgendaLine } from './Agenda'
import { blockTask } from './Grid'
export function Timeline({ slots, date }: { slots: Slot[]; date: string }) {
  const { data } = useLedger()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 7 * 57
  }, [date])
  return (
    <div ref={ref} className="time-scroll timeline">
      {slots
        .filter((s) => s.all)
        .map((s) => (
          <AgendaLine key={s.row.id + s.occ} slot={s} />
        ))}
      {Array.from({ length: 24 }, (_, i) => {
        const start = i * 60,
          items = slots.filter((s) => !s.all && Math.floor(timing(s, date).start / 60) === i)
        return (
          <div
            className="time-row"
            key={i}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const task = data.task.find((t) => t.id === e.dataTransfer.getData('text/plain'))
              if (task) blockTask(task, date, start)
            }}
          >
            <button
              aria-label={String(i).padStart(2, '0') + ':00 · Tambah kegiatan'}
              onClick={() => open({ kind: 'event', ...localRange(date, start, start + 60) })}
            >
              {String(i).padStart(2, '0')}:00
            </button>
            <div>
              {items.length ? (
                items.map((s) => <AgendaLine slot={s} key={s.row.id + s.occ} />)
              ) : (
                <span className="timeline-empty">Kosong</span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
