import { Eye, EyeOff, ArrowDownLeft, ArrowUpRight, Equal, CheckCircle2, Circle } from 'lucide-react'
import { type Tx, type Item } from '@dailyhub/shared/domain/schema'
import { balances, sum, totals } from '@dailyhub/shared/domain/finance'
import { change } from '@dailyhub/shared/domain/period'
import { rp, fmt } from '@dailyhub/shared/i18n'
import { configure, open, useLedger } from '../../data/store'
import { IconButton } from '../../components/ui/kit'
import { Link } from 'react-router-dom'

export function Metrics({
  wallets,
  entries,
  rows,
  previous,
  to,
  until,
}: {
  wallets: Item<'wallet'>[]
  entries: Tx[]
  rows: Tx[]
  previous: Tx[]
  to: string
  until: string
}) {
  const { data, prefs } = useLedger()
  const isFresh = !entries.length && wallets.every((w) => w.opening === 0)

  if (isFresh) {
    const steps = [
      {
        label: 'Tambah dompet',
        done: wallets.length > 1 || wallets.some((w) => w.opening !== 0),
        act: () => open({ kind: 'wallet' }),
      },
      {
        label: 'Catat transaksi pertama',
        done: entries.length > 0,
        act: () => open({ kind: 'tx' }),
      },
      {
        label: 'Buat anggaran',
        done: data.budget.length > 0,
        act: () => open({ kind: 'budget' }),
      },
      {
        label: 'Atur kategori',
        done: data.category.length > 0,
        act: () => open({ kind: 'category' }),
      },
    ]
    return (
      <section className="figures onboarding" aria-label="Langkah awal">
        <div className="balance">
          <strong>Mulai mencatat</strong>
          <small>Lengkapi empat langkah dasar agar ringkasan keuangan aktif.</small>
        </div>
        <div className="checklist-grid">
          {steps.map((s) => (
            <button key={s.label} className="line onboard-step" onClick={s.act}>
              {s.done ? <CheckCircle2 size={17} className="positive" /> : <Circle size={17} />}
              <span className="grow left">{s.label}</span>
            </button>
          ))}
        </div>
      </section>
    )
  }

  const balance = (date: string) =>
    sum(
      balances(
        wallets,
        entries.filter((r) => r.start.slice(0, 10) <= date),
      ),
    )
  const label = (value: number) => (prefs.private ? 'Rp •••••••' : rp(value))
  const comparison = (n: number, old: number, expense = false) => {
    if (!old) return null
    const d = change(n, old)
    if (d === null || d === 0 || prefs.private) return null
    const good = d < 0 === expense
    const TrendIcon = d > 0 ? ArrowUpRight : ArrowDownLeft
    return (
      <small className={'delta ' + (good ? 'positive' : 'negative')}>
        <TrendIcon size={13} aria-hidden="true" />
        {d > 0 ? '+' : ''}
        {d.toLocaleString('id-ID')}%
      </small>
    )
  }
  const current = totals(rows),
    before = totals(previous)
  const total = balance(to)
  const totalDelta = comparison(total, balance(until))
  return (
    <section className="figures" aria-label="Posisi keuangan">
      <div className="balance">
        <div className="row">
          <Link to="/keuangan/wallet">Saldo seluruh dompet</Link>
          <IconButton
            label={prefs.private ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            onClick={() => configure({ private: !prefs.private })}
          >
            {prefs.private ? <EyeOff /> : <Eye />}
          </IconButton>
        </div>
        <strong key={label(total)}>{label(total)}</strong>
        {totalDelta && (
          <div className="row">
            {totalDelta}
            <small>dibanding {fmt(until)}</small>
          </div>
        )}
      </div>
      <div className="ledger-lines">
        {(['income', 'expense', 'net'] as const).map((key, i) => {
          const Icon = [ArrowDownLeft, ArrowUpRight, Equal][i]
          const delta = comparison(current[key], before[key], i === 1)
          return (
            <div key={key} className="figure">
              <span className="figure-label">
                <Icon size={16} className={['positive', 'negative', ''][i]} aria-hidden="true" />
                {['Pemasukan', 'Pengeluaran', 'Selisih'][i]}
              </span>
              <span className="figure-val">
                <b key={label(current[key])} className="numeric">
                  {label(current[key])}
                </b>
                {delta}
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
