import { MapPin, Wallet } from 'lucide-react'
import { fmt } from '@dailyhub/shared/i18n'
import { type Slot } from '@dailyhub/shared/domain/calendar'
import { edit } from '../../data/store'

export function AgendaLine({ slot, withDate = false }: { slot: Slot; withDate?: boolean }) {
  const r = slot.row
  const timeText = withDate
    ? fmt(slot.start, 'd MMM')
    : slot.all
      ? 'Seharian'
      : `${fmt(slot.start, 'HH.mm')} – ${fmt(slot.end, 'HH.mm')}`
  return (
    <button className="line agenda-line" onClick={() => edit(r, slot.occ)}>
      <span className="time-label">{timeText}</span>
      <span className="agenda-dot" style={{ background: slot.color }} />
      <span className="grow left">
        <b>
          {r.kind !== 'event' && <Wallet size={15} />} {r.name}
        </b>
        {(withDate || (r.kind === 'event' && r.location)) && (
          <small className="row">
            {withDate && !slot.all && `${fmt(slot.start, 'HH.mm')} – ${fmt(slot.end, 'HH.mm')}`}
            {r.kind === 'event' && r.location && (
              <>
                <MapPin size={13} />
                {r.location}
              </>
            )}
          </small>
        )}
      </span>
      {r.kind === 'event' && r.category && (
        <span
          className="pill agenda-cat"
          style={{ backgroundColor: 'color-mix(in srgb,' + slot.color + ' 16%,var(--bg-surface))' }}
        >
          {r.category}
        </span>
      )}
    </button>
  )
}
