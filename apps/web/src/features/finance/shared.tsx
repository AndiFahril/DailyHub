import {
  Coffee,
  ShoppingBag,
  Car,
  House,
  HeartPulse,
  Film,
  Wallet,
  Utensils,
  Briefcase,
  GraduationCap,
  Gift,
  Plane,
  PiggyBank,
  Receipt,
  Shirt,
  ArrowRightLeft,
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
} from 'lucide-react'
import type { Item, Tx } from '@dailyhub/shared/domain/schema'
import { useLedger, edit } from '../../data/store'
import { rp, fmt } from '@dailyhub/shared/i18n'
import { budget, goal } from '@dailyhub/shared/domain/finance'
import { day } from '@dailyhub/shared/i18n'
import { Progress } from '../../components/ui/kit'
export const icons = {
  Utensils,
  ShoppingBag,
  Car,
  House,
  HeartPulse,
  Film,
  Wallet,
  Coffee,
  Briefcase,
  GraduationCap,
  Gift,
  Plane,
  PiggyBank,
  Receipt,
  Shirt,
  Plus,
}
export function CategoryIcon({
  category,
  transfer,
}: {
  category?: Item<'category'>
  transfer?: boolean
}) {
  const I = transfer
    ? ArrowRightLeft
    : category && Object.hasOwn(icons, category.icon)
      ? icons[category.icon as keyof typeof icons]
      : Wallet
  const color = category?.color ?? 'var(--accent)'
  return (
    <span
      className="badge-icon"
      style={{ color, backgroundColor: 'color-mix(in srgb,' + color + ' 11%,var(--card))' }}
    >
      <I />
    </span>
  )
}
export function TxLine({ r }: { r: Tx }) {
  const { data } = useLedger()
  const transfer = r.type === 'Transfer'
  const Icon = transfer ? ArrowRightLeft : r.type === 'Pemasukan' ? ArrowDownLeft : ArrowUpRight
  const tone = transfer ? 'neutral' : r.type === 'Pemasukan' ? 'positive' : 'negative'
  const wallet = (id: string) => data.wallet.find((w) => w.id === id)?.name
  return (
    <button className="line tx-item" onClick={() => edit(r)}>
      <span title={r.type} className={'flow-icon ' + tone}>
        <Icon />
        <span className="sr-only">{r.type}</span>
      </span>
      <span className="grow left">
        <b>{r.name}</b>
        <small>
          {transfer && (
            <>
              {wallet(r.wallet)} → {wallet(r.to)} ·{' '}
            </>
          )}
          {fmt(r.start, 'd MMM yyyy · HH:mm')} · {transfer ? r.type : wallet(r.wallet)}
          {r.freq !== 'Tidak' ? ' · ' + r.freq : ''}
        </small>
      </span>
      <b className={'amount ' + tone}>
        {r.type === 'Pengeluaran' ? '−' : r.type === 'Pemasukan' ? '+' : ''}
        {rp(r.amount)}
      </b>
    </button>
  )
}
export function Track({ r }: { r: Item<'budget' | 'goal' | 'debt'> }) {
  const { data } = useLedger()
  const a = r.kind === 'budget' ? budget(r, data.tx) : goal(r, day())
  const title = r.kind === 'budget' ? data.category.find((x) => x.id === r.category)?.name : r.name
  return (
    <button className="track" onClick={() => edit(r)}>
      <span className="between">
        <b>{title}</b>
        <b>{Math.floor(a.percent)}%</b>
      </span>
      <Progress value={a.percent} label={title || r.name} />
      <span className="between">
        <small>
          {rp('used' in a ? a.used : a.paid)} dari {rp(r.amount)}
        </small>
        {'warning' in a ? (
          <small className="negative">{a.warning}</small>
        ) : (
          <small>
            {!a.remaining
              ? 'Tercapai'
              : r.kind === 'debt'
                ? r.type + ' · ' + fmt(r.due)
                : a.eta
                  ? 'Estimasi ' + fmt(a.eta)
                  : 'Belum ada setoran'}
          </small>
        )}
      </span>
    </button>
  )
}
