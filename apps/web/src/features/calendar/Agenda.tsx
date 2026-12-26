import { MapPin, Wallet, Clock } from 'lucide-react'
import { fmt } from '@dailyhub/shared/i18n'
import { type Slot } from '@dailyhub/shared/domain/calendar'
import { edit } from '../../data/store'
export function AgendaLine({ slot, withDate = false }: { slot: Slot; withDate?: boolean }) {
  const r = slot.row
  return (
    <button className="line agenda-line" onClick={() => edit(r, slot.occ)}>
      <span className="time-label">
        {withDate ? fmt(slot.start, 'd MMM') : slot.all ? 'Seharian' : fmt(slot.start, 'HH:mm')}
      </span>
      <span className="stripe" style={{ background: slot.color }} />
      <span className="grow left">
        <b>
          {r.kind !== 'event' && <Wallet size={15} />} {r.name}
        </b>
        <small className="row">
          {!slot.all && (
            <>
              <Clock size={13} />
              {fmt(slot.start, 'HH:mm')} – {fmt(slot.end, 'HH:mm')}
            </>
          )}
          {r.kind === 'event' && r.location && (
            <>
              <MapPin size={13} />
              {r.location}
            </>
          )}
        </small>
      </span>
      {r.kind === 'event' && r.category && (
        <span className="pill" style={{ backgroundColor: slot.color + '1b' }}>
          {r.category}
        </span>
      )}
    </button>
  )
}
