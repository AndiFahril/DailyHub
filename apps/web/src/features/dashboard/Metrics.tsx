import { Eye, EyeOff, ArrowDownLeft, ArrowUpRight, CheckCircle2, Circle, Wallet } from 'lucide-react'
import { type Tx, type Item } from '@dailyhub/shared/domain/schema'
import { balances, sum, totals } from '@dailyhub/shared/domain/finance'
import { change } from '@dailyhub/shared/domain/period'
import { rp, rpCompact, fmt } from '@dailyhub/shared/i18n'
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
      <section className="panel figures-panel onboarding" aria-label="Langkah awal">
        <div className="between panel-head">
          <h2>Ringkasan saldo</h2>
        </div>
        <div className="onboarding-body">
          <div className="onboarding-intro">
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
        </div>
      </section>
    )
  }

  const walletBalances = balances(
    wallets,
    entries.filter((r) => r.start.slice(0, 10) <= to),
  )
  const previousBalance = sum(
    balances(
      wallets,
      entries.filter((r) => r.start.slice(0, 10) <= until),
    ),
  )
  const total = sum(walletBalances)
  const current = totals(rows)
  const before = totals(previous)

  const mask = (value: string) => (prefs.private ? 'Rp •••••••' : value)
  const signed = (value: number, sign: '+' | '−') =>
    mask(value === 0 ? rp(0) : sign + rp(Math.abs(value)))
  const netLabel = () => {
    if (prefs.private) return 'Selisih Rp •••••••'
    const prefix = current.net > 0 ? '+' : current.net < 0 ? '−' : ''
    return 'Selisih ' + prefix + rp(Math.abs(current.net))
  }
  const deltaText = (n: number, old: number) => {
    if (!old || prefs.private) return null
    const d = change(n, old)
    if (d === null || d === 0) return null
    return `${d > 0 ? '+' : '−'}${Math.abs(d).toLocaleString('id-ID')}% dibanding ${fmt(until)}`
  }

  const totalDelta = deltaText(total, previousBalance)
  const incomeDelta = deltaText(current.income, before.income)
  const expenseDelta = deltaText(current.expense, before.expense)
  const netDelta = deltaText(current.net, before.net)
  const topWallets = walletBalances.slice(0, 3)
  const incomeCount = rows.filter((r) => r.type === 'Pemasukan').length
  const expenseCount = rows.filter((r) => r.type === 'Pengeluaran').length
  const netTone = current.net > 0 ? 'lime' : current.net < 0 ? 'danger' : ''

  return (
    <section className="figures-section" aria-label="Posisi keuangan">
      <div className="between figures-head">
        <h2>Ringkasan saldo</h2>
        <span className={'pill figures-net numeric ' + netTone} title={netDelta ?? undefined}>
          {netLabel()}
        </span>
      </div>

      <div className="figures-grid">
        <article className="metric-card metric-balance">
          <div className="between metric-head">
            <Link to="/keuangan/wallet" className="row balance-link">
              <Wallet size={15} className="balance-gold-icon" aria-hidden="true" />
              <span>Saldo seluruh dompet</span>
            </Link>
            <IconButton
              label={prefs.private ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
              onClick={() => configure({ private: !prefs.private })}
            >
              {prefs.private ? <EyeOff size={16} /> : <Eye size={16} />}
            </IconButton>
          </div>
          <div className="metric-body">
            <strong key={mask(rp(total))} className="metric-amount metric-amount-lg numeric">
              {mask(rp(total))}
            </strong>
            {totalDelta && <small className="metric-delta">{totalDelta}</small>}
          </div>
          {topWallets.length > 0 && (
            <div className="metric-wallets">
              {topWallets.map((w) => (
                <span key={w.id} className="metric-wallet-chip numeric">
                  <span>{w.name}</span>
                  <b>{prefs.private ? '••••' : rpCompact(w.amount)}</b>
                </span>
              ))}
            </div>
          )}
        </article>

        <article className="metric-card metric-income">
          <div className="between metric-head">
            <span>Pemasukan</span>
            <span className="metric-icon metric-icon-income" aria-hidden="true">
              <ArrowDownLeft size={16} />
            </span>
          </div>
          <div className="metric-body">
            <strong key={signed(current.income, '+')} className="metric-amount numeric positive">
              {signed(current.income, '+')}
            </strong>
            {incomeDelta && <span className="metric-delta-badge positive">{incomeDelta}</span>}
          </div>
          <div className="metric-foot">
            <span>{incomeCount > 0 ? `${incomeCount} transaksi masuk` : 'Belum ada pemasukan'}</span>
          </div>
        </article>

        <article className="metric-card metric-expense">
          <div className="between metric-head">
            <span>Pengeluaran</span>
            <span className="metric-icon metric-icon-expense" aria-hidden="true">
              <ArrowUpRight size={16} />
            </span>
          </div>
          <div className="metric-body">
            <strong key={signed(current.expense, '−')} className="metric-amount numeric">
              {signed(current.expense, '−')}
            </strong>
            {expenseDelta && <span className="metric-delta-badge">{expenseDelta}</span>}
          </div>
          <div className="metric-foot">
            <span>
              {expenseCount > 0 ? `${expenseCount} transaksi keluar` : 'Belum ada pengeluaran'}
            </span>
          </div>
        </article>
      </div>
    </section>
  )
}
