import { type Slot } from '@dailyhub/shared/domain/calendar'
import { type Item } from '@dailyhub/shared/domain/schema'
import { goal, budget } from '@dailyhub/shared/domain/finance'
import { day, fmt } from '@dailyhub/shared/i18n'
import { edit, useLedger } from '../../data/store'
import { Progress } from '../../components/ui/kit'

export function AgendaPreview({ slot, later = false }: { slot: Slot; later?: boolean }) {
  return (
    <button className="line preview" onClick={() => edit(slot.row, slot.occ)}>
      <i style={{ background: slot.color }} />
      <time>{later ? fmt(slot.start, 'd MMM') : slot.all ? 'Seharian' : fmt(slot.start, 'HH:mm')}</time>
      <b className="grow left">{slot.row.name}</b>
    </button>
  )
}

export function TrackPreview({ r }: { r: Item<'budget' | 'goal'> }) {
  const { data } = useLedger()
  const amount = r.kind === 'budget' ? budget(r, data.tx) : goal(r, day())
  const title =
    r.kind === 'budget' ? (data.category.find((c) => c.id === r.category)?.name ?? r.name) : r.name
  return (
    <button className="track" onClick={() => edit(r)}>
      <div className="between">
        <b>{title}</b>
        <span className="numeric">{Math.floor(amount.percent)}%</span>
      </div>
      <Progress label={title} value={amount.percent} />
    </button>
  )
}
