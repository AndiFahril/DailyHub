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
import { rp, fmt, day } from '@dailyhub/shared/i18n'
import { budget, goal } from '@dailyhub/shared/domain/finance'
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
      style={{ color, backgroundColor: 'color-mix(in srgb,' + color + ' 14%,var(--bg-surface))' }}
    >
      <I />
    </span>
  )
}

export function TxLine({ r }: { r: Tx }) {
  const { data } = useLedger()
  const transfer = r.type === 'Transfer'
  const category = !transfer ? data.category.find((c) => c.id === r.category) : undefined
  const CatIcon =
    !transfer && r.type === 'Pengeluaran' && category && Object.hasOwn(icons, category.icon)
      ? icons[category.icon as keyof typeof icons]
      : null
  const Icon =
    CatIcon ?? (transfer ? ArrowRightLeft : r.type === 'Pemasukan' ? ArrowDownLeft : ArrowUpRight)
  const tone = transfer ? 'neutral' : r.type === 'Pemasukan' ? 'positive' : 'expense'
  const wallet = (id: string) => data.wallet.find((w) => w.id === id)?.name
  const subtitle = transfer
    ? `${wallet(r.wallet) ?? ''} → ${wallet(r.to) ?? ''}${r.freq !== 'Tidak' ? ' · ' + r.freq : ''}`
    : [wallet(r.wallet), category?.name, r.freq !== 'Tidak' ? r.freq : ''].filter(Boolean).join(' · ')
  return (
    <button className="line tx-item" onClick={() => edit(r)}>
      <span title={r.type} className={'flow-icon ' + tone}>
        <Icon />
        <span className="sr-only">{r.type}</span>
      </span>
      <span className="grow left">
        <b>{r.name}</b>
        <small>{subtitle}</small>
      </span>
      <span className="tx-date">{fmt(r.start, 'd MMM · HH.mm')}</span>
      <b className={'amount ' + (r.type === 'Pemasukan' ? 'positive' : '')}>
        {r.type === 'Pengeluaran' ? '−' : r.type === 'Pemasukan' ? '+' : ''}
        {rp(r.amount)}
      </b>
    </button>
  )
}

export function Track({ r }: { r: Item<'budget' | 'goal' | 'debt'> }) {
  const { data } = useLedger()
  const today = day()
  const a = r.kind === 'budget' ? budget(r, data.tx) : goal(r, today)
  const title = r.kind === 'budget' ? data.category.find((x) => x.id === r.category)?.name : r.name
  const exceeded = r.kind === 'budget' && a.percent >= 100
  const nearLimit = r.kind === 'budget' && !exceeded && a.percent >= 80
  const overdue = r.kind === 'debt' && 'remaining' in a && a.remaining > 0 && r.due < today
  const achieved = r.kind === 'goal' && 'remaining' in a && !a.remaining
  const usedLabel =
    r.kind === 'budget'
      ? 'terpakai'
      : r.kind === 'goal'
        ? 'terkumpul'
        : r.type === 'Hutang'
          ? 'terbayar'
          : 'diterima'

  return (
    <button
      className={'track finance-track' + (overdue ? ' finance-track-overdue' : '')}
      onClick={() => edit(r)}
    >
      <span className="between finance-track-head">
        <span className="finance-track-title">
          <b>{title || r.name}</b>
          {exceeded && <span className="pill pill-danger">Batas tercapai</span>}
          {nearLimit && <span className="pill pill-warn">Hampir habis</span>}
          {achieved && <span className="pill pill-warn">Tercapai</span>}
          {r.kind === 'debt' && (
            <span className={'pill ' + (r.type === 'Hutang' ? 'pill-navy' : 'pill-sky')}>{r.type}</span>
          )}
          {overdue && <span className="pill pill-danger">Lewat tenggat</span>}
        </span>
        <span
          className={
            'numeric finance-track-pct ' +
            (exceeded || overdue ? 'negative' : achieved ? 'positive' : '')
          }
        >
          {Math.floor(a.percent)}%
        </span>
      </span>
      <Progress value={a.percent} label={title || r.name} goal={r.kind === 'goal'} />
      <span className="between finance-track-foot">
        <small>
          {rp('used' in a ? a.used : a.paid)} {usedLabel} dari {rp(r.amount)}
        </small>
        {'warning' in a ? (
          exceeded ? (
            <small className="negative">Melebihi {rp(a.used - r.amount)}</small>
          ) : (
            <small>Sisa {rp(Math.max(0, r.amount - a.used))}</small>
          )
        ) : achieved ? (
          <small className="positive">Target terpenuhi</small>
        ) : r.kind === 'debt' ? (
          <small className={overdue ? 'negative' : ''}>Jatuh tempo {fmt(r.due)}</small>
        ) : (
          <small>{a.eta ? 'Estimasi tercapai: ' + fmt(a.eta, 'MMM yyyy') : 'Belum ada setoran'}</small>
        )}
      </span>
    </button>
  )
}
