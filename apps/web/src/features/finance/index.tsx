import { useMemo, useRef, useState } from 'react'
import { Combo } from '../../components/ui/Combo'
import { Ordered } from '../../components/ui/Sortable'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Plus, SlidersHorizontal, Wallet } from 'lucide-react'
import { edit, open, useLedger } from '../../data/store'
import { balances, filterTx, type Filter, sum } from '@dailyhub/shared/domain/finance'
import { categoryFlow, txTypes, type Tx } from '@dailyhub/shared/domain/schema'
import { day, month, rp, t } from '@dailyhub/shared/i18n'
import { Button, Input, Tabs, Select, PageTitle, Empty, History, Panel } from '../../components/ui/kit'
import { MoneyInput } from '../../components/ui/Money'
import { CategoryIcon, Track, TxLine } from './shared'
import './finance.css'

const initial: Filter = {
  query: '',
  from: '',
  to: '',
  min: '',
  max: '',
  tag: '',
  wallet: '',
  category: '',
  type: '',
  sort: 'Terbaru',
}

function Virtual({ rows }: { rows: Tx[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const v = useVirtualizer({
    count: rows.length,
    getScrollElement: () => ref.current,
    estimateSize: () => 74,
    overscan: 6,
  })
  return (
    <div className="scroll-list" ref={ref}>
      <div style={{ height: v.getTotalSize(), position: 'relative' }}>
        {v.getVirtualItems().map((x) => (
          <div
            data-index={x.index}
            ref={v.measureElement}
            key={x.key}
            style={{ position: 'absolute', width: '100%', transform: 'translateY(' + x.start + 'px)' }}
          >
            <TxLine r={rows[x.index]} />
          </div>
        ))}
      </div>
    </div>
  )
}

const choices = ['Semua', ...txTypes] as const
const keys = ['semua', 'keluar', 'masuk', 'transfer']

function Transactions() {
  const [params, setParams] = useSearchParams()
  const active = choices[keys.indexOf(params.get('jenis') ?? '')] ?? 'Semua'
  const type = active === 'Semua' ? '' : active
  const { data } = useLedger()
  const [f, set] = useState(initial),
    [show, toggle] = useState(false),
    [page, go] = useState(0)
  const bind = (k: keyof Filter) => ({
    value: f[k],
    onChange: (e: { target: { value: string } }) => {
      set({ ...f, [k]: e.target.value })
      go(0)
    },
  })
  const hasFilter = Boolean(
    f.query || f.from || f.to || f.min || f.max || f.tag || f.wallet || f.category || type,
  )
  const reset = () => {
    set(initial)
    go(0)
  }
  const rows = useMemo(() => filterTx(data.tx, { ...f, type }), [data.tx, f, type])
  const last = Math.max(0, Math.ceil(rows.length / 250) - 1),
    index = Math.min(last, page)
  return (
    <Panel title={'Transaksi (' + rows.length + ')'} action={<History />}>
      <div className="tx-controls">
        <div className="tx-kind">
          <Tabs
            items={choices}
            value={active}
            onChange={(v) => {
              const next = new URLSearchParams(params)
              next.set('jenis', keys[choices.indexOf(v)])
              setParams(next)
              go(0)
            }}
          />
        </div>
        <div className="toolbar">
          <input
            {...bind('query')}
            aria-label="Cari transaksi"
            placeholder="Cari transaksi, tag, catatan…"
          />
          <Button onClick={() => toggle(!show)} aria-expanded={show} aria-pressed={show || hasFilter}>
            <SlidersHorizontal />
            Filter
          </Button>
          <Select
            label=""
            aria-label="Urutkan"
            {...bind('sort')}
            options={['Terbaru', 'Terlama', 'Terbesar', 'Terkecil']}
          />
        </div>
      </div>
      {show && (
        <div className="form-grid filters mb-4">
          {(['from', 'to'] as const).map((k, i) => (
            <Input key={k} label={['Mulai', 'Sampai'][i]} type="date" {...bind(k)} />
          ))}
          {(['min', 'max'] as const).map((k, i) => (
            <MoneyInput
              key={k}
              label={['Minimum', 'Maksimum'][i]}
              value={f[k]}
              onValueChange={(num) =>
                bind(k).onChange({ target: { value: num !== undefined ? String(num) : '' } })
              }
            />
          ))}
          <Combo
            label="Tag"
            free
            items={[...new Set(data.tx.flatMap((x) => x.tags))].map((name) => ({ name, id: name }))}
            value={f.tag}
            onPick={(v) => bind('tag').onChange({ target: { value: v } })}
            empty="Semua tag"
          />
          {(['category', 'wallet'] as const).map((k) => {
            const list =
              k === 'category' && (type === 'Pemasukan' || type === 'Pengeluaran')
                ? data.category.filter((c) => categoryFlow(c) === type)
                : data[k]
            return (
              <Combo
                key={k}
                label={t[k]}
                items={[{ id: '', name: 'Semua' }, ...list]}
                value={f[k]}
                onPick={(v) => bind(k).onChange({ target: { value: v } })}
              />
            )
          })}
          <Button onClick={reset}>Atur ulang</Button>
        </div>
      )}
      <div key={active} className="tx-history">
        {(rows.length > 0 || type) && (
          <div className="tx-stats" aria-live="polite">
            {txTypes.map((x, i) => {
              if (type && x !== type) return null
              const total = sum(rows.filter((r) => r.type === x))
              return (
                <div key={x}>
                  <small>{['Total keluar', 'Total masuk', 'Total transfer'][i]}</small>
                  <strong className={['tx-out', 'tx-in', 'tx-transfer'][i]}>{rp(total)}</strong>
                </div>
              )
            })}
          </div>
        )}
        {!rows.length ? (
          <Empty
            action={
              hasFilter ? (
                <button className="text-action" onClick={reset}>
                  Atur ulang filter
                </button>
              ) : (
                <button className="text-action" onClick={() => open({ kind: 'tx' })}>
                  Catat transaksi pertama
                </button>
              )
            }
          >
            {hasFilter ? 'Tidak ada transaksi yang cocok.' : 'Belum ada transaksi.'}
          </Empty>
        ) : (
          <Virtual key={index + JSON.stringify(f)} rows={rows.slice(index * 250, index * 250 + 250)} />
        )}
      </div>
      {last > 0 && (
        <div className="between">
          <Button disabled={!index} onClick={() => go(index - 1)}>
            Sebelumnya
          </Button>
          {index + 1} / {last + 1}
          <Button disabled={index === last} onClick={() => go(index + 1)}>
            Berikutnya
          </Button>
        </div>
      )}
    </Panel>
  )
}

export const sections = ['tx', 'wallet', 'category', 'budget', 'goal', 'debt'] as const

export default function Finance() {
  const { data } = useLedger(),
    { part } = useParams(),
    k = sections.find((x) => x === part) ?? 'tx'
  const [period, setPeriod] = useState(month())
  const wallets = useMemo(
    () =>
      balances(
        data.wallet,
        data.tx.filter((x) => x.start.slice(0, 10) <= day()),
      ),
    [data],
  )
  const rows = k === 'budget' ? data.budget.filter((x) => x.month === period) : data[k]
  const isTrackSection = k === 'budget' || k === 'goal' || k === 'debt'
  const totalBalance = sum(wallets)
  return (
    <>
      <PageTitle title={t.finance}>
        <Button
          className="primary mobile-icon-btn"
          aria-label={'Tambah ' + t[k]}
          title={'Tambah ' + t[k]}
          onClick={() => open({ kind: k })}
        >
          <Plus aria-hidden="true" />
          <span>Tambah {t[k]}</span>
        </Button>
      </PageTitle>
      <div className="finance-balance-card" aria-label="Ringkasan total saldo">
        <div className="finance-balance-main">
          <span className="finance-balance-icon" aria-hidden="true">
            <Wallet size={20} />
          </span>
          <div className="finance-balance-copy">
            <small>Total saldo saat ini</small>
            <strong className="numeric">{rp(totalBalance)}</strong>
          </div>
        </div>
        <span className="pill numeric">{wallets.length} dompet</span>
      </div>
      <div className="subnav">
        {sections.map((x) => (
          <Link key={x} className={x === k ? 'active' : ''} to={'/keuangan/' + x}>
            {t[x]}
          </Link>
        ))}
      </div>
      {k === 'tx' ? (
        <Transactions />
      ) : (
        <Panel
          title={`${t[k]} (${rows.length})`}
          action={
            <div className="row">
              {k === 'budget' && (
                <input
                  className="budget-month"
                  type="month"
                  aria-label="Bulan anggaran"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                />
              )}
              <History />
            </div>
          }
        >
          {!rows.length && (
            <Empty
              action={
                <button className="text-action" onClick={() => open({ kind: k })}>
                  Tambah {t[k]}
                </button>
              }
            >
              Belum ada {t[k].toLowerCase()}.
            </Empty>
          )}
          <Ordered
            items={[...rows]}
            className={isTrackSection ? 'finance-tracks' : k === 'wallet' ? 'wallet-grid' : ''}
          >
            {(x) =>
              x.kind === 'wallet' ? (
                <button className="wallet-card" key={x.id} onClick={() => edit(x)}>
                  <div className="between wallet-card-head">
                    <CategoryIcon />
                    <span className="pill">{x.type}</span>
                  </div>
                  <div className="wallet-card-body">
                    <b>{x.name}</b>
                    <strong className="numeric wallet-card-amount">
                      {rp(wallets.find((w) => w.id === x.id)?.amount ?? 0)}
                    </strong>
                  </div>
                </button>
              ) : x.kind === 'category' ? (
                <button className="line" key={x.id} onClick={() => edit(x)}>
                  <CategoryIcon category={x} />
                  <span className="grow left finance-row-title">
                    <b>{x.name}</b>
                  </span>
                  <span className={'pill ' + (categoryFlow(x) === 'Pemasukan' ? 'positive' : '')}>
                    {categoryFlow(x)}
                  </span>
                  {x.archived ? (
                    <span className="pill">Diarsipkan</span>
                  ) : (
                    <small>
                      {data.category.find((y) => y.id === x.parent)?.name
                        ? 'Induk: ' + data.category.find((y) => y.id === x.parent)?.name
                        : 'Kategori utama'}
                    </small>
                  )}
                </button>
              ) : x.kind !== 'tx' ? (
                <Track key={x.id} r={x} />
              ) : null
            }
          </Ordered>
        </Panel>
      )}
    </>
  )
}
