import { type Slot } from '@dailyhub/shared/domain/calendar'
import { type Item } from '@dailyhub/shared/domain/schema'
import { goal, budget } from '@dailyhub/shared/domain/finance'
import { day, fmt, rp, rpCompact } from '@dailyhub/shared/i18n'
import { edit, useLedger } from '../../data/store'
import { Progress } from '../../components/ui/kit'

export function AgendaPreview({ slot, later = false }: { slot: Slot; later?: boolean }) {
  const timeText = later
    ? fmt(slot.start, 'd MMM')
    : slot.all
      ? 'Seharian'
      : slot.end && slot.end !== slot.start
        ? `${fmt(slot.start, 'HH.mm')}–${fmt(slot.end, 'HH.mm')}`
        : fmt(slot.start, 'HH.mm')
  const location = slot.row.kind === 'event' ? slot.row.location : ''
  return (
    <button className="line preview agenda-preview" onClick={() => edit(slot.row, slot.occ)}>
      <i style={{ background: slot.color }} />
      <time className="agenda-time numeric">{timeText}</time>
      <b className="grow left">{slot.row.name}</b>
      {location && <small className="agenda-loc">{location}</small>}
    </button>
  )
}

export function TrackPreview({ r }: { r: Item<'budget' | 'goal'> }) {
  const { data } = useLedger()
  const title =
    r.kind === 'budget' ? (data.category.find((c) => c.id === r.category)?.name ?? r.name) : r.name
  if (r.kind === 'budget') {
    const amount = budget(r, data.tx)
    const exceeded = amount.percent >= 100
    return (
      <button className="track" onClick={() => edit(r)}>
        <div className="between track-head">
          <b>{title}</b>
          <span className={'track-meta numeric ' + (exceeded ? 'negative' : '')}>
            {exceeded
              ? `Batas tercapai · ${rp(amount.used)}`
              : `${rp(amount.used)} / ${rp(r.amount)}`}
          </span>
        </div>
        <Progress label={title} value={amount.percent} />
      </button>
    )
  }
  const amount = goal(r, day())
  return (
    <button className="track" onClick={() => edit(r)} title={`${rp(amount.paid)} / ${rp(r.amount)}`}>
      <div className="between track-head">
        <b>{title}</b>
        <span className="track-meta numeric">
          {Math.floor(amount.percent)}% · {rpCompact(amount.paid)}
        </span>
      </div>
      <Progress label={title} value={amount.percent} />
    </button>
  )
}
