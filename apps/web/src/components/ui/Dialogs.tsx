import { lazy, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { addDays } from '@dailyhub/shared/domain/civil'
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CalendarPlus,
  FileUp,
  HeartPulse,
  LayoutDashboard,
  ListPlus,
  Search,
  Settings,
  Wallet,
  ChevronUp,
  ChevronDown,
} from 'lucide-react'
import { defaultHidden } from '@dailyhub/shared/domain/schema'
import { open, useUI, edit, useLedger, movePreference, configure } from '../../data/store'
import { day, fmt, rp, t } from '@dailyhub/shared/i18n'
import { schedule } from '@dailyhub/shared/domain/calendar'
import { budget } from '@dailyhub/shared/domain/finance'
import { Button, Modal, Drawer, Check, Empty, IconButton } from './kit'
import { AgendaLine } from '../../features/calendar/Agenda'
import { widgets, ordered } from '../../features/dashboard/widgets'
import { TaskForm } from '../../features/notes/task'
import Focus from '../../features/notes/Focus'

const Intro = lazy(() => import('../../features/settings').then((m) => ({ default: m.Intro })))
const FinanceForm = lazy(() => import('../../features/finance/Form')),
  EventForm = lazy(() => import('../../features/calendar/Form')),
  Editor = lazy(() => import('../../features/notes/Editor')),
  Exchange = lazy(() => import('../../features/finance/Exchange'))

function Quick({ search = false }: { search?: boolean }) {
  const { data } = useLedger(),
    navigate = useNavigate(),
    [q, set] = useState('')
  const match = (s: string) => s.toLowerCase().includes(q.toLowerCase().trim())
  const items = Object.values(data)
    .flat()
    .filter(
      (r) =>
        !('deleted' in r && r.deleted) &&
        match(
          [
            r.name,
            t[r.kind],
            ...('tags' in r ? r.tags : []),
            'html' in r
              ? r.html.replace(/<[^>]+>/g, '')
              : 'details' in r
                ? r.details
                : 'memo' in r
                  ? r.memo
                  : '',
          ].join(' '),
        ),
    )
    .slice(0, 30)
  const cmds = [
    ['tx', Wallet, 'Catat keluar atau masuk'],
    ['event', CalendarPlus, 'Jadwalkan di kalender'],
    ['task', ListPlus, 'Tambah ke daftar kerja'],
    ['note', BookOpen, 'Tulis ide atau notulen'],
  ] as const

  return (
    <Modal title={search ? 'Pencarian & perintah' : 'Tambah'}>
      <div
        className="stack"
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
          const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('.command'))
          if (!buttons.length) return
          e.preventDefault()
          const idx = buttons.indexOf(document.activeElement as HTMLElement)
          const next =
            e.key === 'ArrowDown'
              ? (idx + 1) % buttons.length
              : (idx - 1 + buttons.length) % buttons.length
          buttons[next]?.focus()
        }}
      >
        {search ? (
          <>
            <div className="search-box">
              <Search size={16} aria-hidden="true" />
              <input
                autoFocus
                aria-label="Pencarian"
                placeholder="Cari transaksi, tugas, catatan, atau agenda…"
                value={q}
                onChange={(e) => set(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter')
                    e.currentTarget.closest('.stack')?.querySelector<HTMLElement>('.command')?.click()
                }}
              />
              <kbd>ESC</kbd>
            </div>
            <div className="commands">
              {q && (
                <>
                  <small className="cmd-group">Hasil pencarian</small>
                  {items.map((r) => {
                    const title =
                      r.kind === 'budget'
                        ? (data.category.find((c) => c.id === r.category)?.name ?? r.name)
                        : r.name
                    const isHealth =
                      r.kind === 'user_health_profile' ||
                      r.kind === 'foods' ||
                      r.kind === 'food_logs' ||
                      r.kind === 'daily_habits' ||
                      r.kind === 'weight_logs'
                    return (
                      <button
                        className="command line"
                        key={r.id}
                        onClick={() => {
                          if (isHealth) {
                            open()
                            void navigate('/kesehatan')
                          } else edit(r)
                        }}
                      >
                        <span className="pill">{t[r.kind]}</span>
                        <span className="grow left">{title}</span>
                        {r.kind === 'tx' && (
                          <small className="numeric">
                            {rp(r.amount)} · {fmt(r.start, 'd MMM')}
                          </small>
                        )}
                      </button>
                    )
                  })}
                  {!items.length && <small className="cmd-empty">Tidak ada entri yang cocok.</small>}
                </>
              )}
              <small className="cmd-group">Perintah cepat</small>
              {cmds
                .filter(([k]) => match('Tambah ' + t[k]))
                .map(([k, I]) => (
                  <button key={k} className="command line" onClick={() => open({ kind: k })}>
                    <I size={16} />
                    Tambah {t[k]}
                  </button>
                ))}
              {match(t.home) && (
                <Link className="command line" to="/" onClick={() => open()}>
                  <LayoutDashboard size={16} />
                  {t.home}
                </Link>
              )}
              {match(t.health) && (
                <Link className="command line" to="/kesehatan" onClick={() => open()}>
                  <HeartPulse size={16} />
                  {t.health}
                </Link>
              )}
              {match('Pengaturan') && (
                <Link className="command line" to="/pengaturan" onClick={() => open()}>
                  <Settings size={16} />
                  Pengaturan
                </Link>
              )}
              {match('Impor Ekspor') && (
                <button className="command line" onClick={() => open('data')}>
                  <FileUp size={16} />
                  Impor / Ekspor
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="quick-grid">
            {cmds.map(([k, I, desc]) => (
              <button
                key={k}
                aria-label={'Tambah ' + t[k]}
                className="command quick-tile"
                onClick={() => open({ kind: k })}
              >
                <span className="quick-tile-icon" aria-hidden="true">
                  <I size={18} />
                </span>
                <b>{t[k]}</b>
                <small>{desc}</small>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  )
}

function Customize() {
  const { prefs } = useLedger(),
    keys = ordered(prefs),
    hidden = prefs.hidden
  function move(i: number, j: number) {
    const copy = [...keys]
    copy.splice(j, 0, ...copy.splice(i, 1))
    void movePreference('order', copy)
  }
  return (
    <Drawer title="Atur widget">
      <div className="stack">
        <small>Centang untuk menampilkan, lalu atur urutan widget di Dashboard.</small>
        <div className="drawer-list">
          {keys.map((k, i) => (
            <div className="drawer-row" key={k}>
              <div className="grow">
                <Check
                  label={widgets[k]}
                  checked={!hidden.includes(k)}
                  onChange={(e) => {
                    const next = e.target.checked ? hidden.filter((x) => x !== k) : [...hidden, k]
                    void configure({ hidden: next })
                  }}
                />
              </div>
              <div className="row">
                <IconButton label={'Naikkan ' + widgets[k]} disabled={!i} onClick={() => move(i, i - 1)}>
                  <ChevronUp size={16} />
                </IconButton>
                <IconButton
                  label={'Turunkan ' + widgets[k]}
                  disabled={i === keys.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ChevronDown size={16} />
                </IconButton>
              </div>
            </div>
          ))}
        </div>
        <div className="drawer-foot">
          <Button onClick={() => void configure({ hidden: defaultHidden, order: [] })}>
            Kembalikan bawaan
          </Button>
        </div>
      </div>
    </Drawer>
  )
}

function Alerts() {
  const { data } = useLedger()
  const slots = schedule(data, day(), day(addDays(new Date(), 7))).filter(
    (x) => x.alerts.length && +x.end > Date.now(),
  )
  const warnings = data.budget.filter((b) => day().startsWith(b.month) && budget(b, data.tx).warning)
  return (
    <Drawer title="Pengingat">
      <div className="stack">
        {warnings.length > 0 && (
          <div className="drawer-section">
            <h3>Peringatan anggaran</h3>
            <div className="drawer-list">
              {warnings.map((b) => {
                const info = budget(b, data.tx)
                const exceeded = info.percent >= 100
                const catName = data.category.find((c) => c.id === b.category)?.name ?? b.name
                return (
                  <button
                    key={b.id}
                    className={'alert-card' + (exceeded ? ' alert-card-danger' : '')}
                    onClick={() => edit(b)}
                  >
                    {exceeded ? (
                      <AlertCircle size={16} className="negative" />
                    ) : (
                      <AlertTriangle size={16} />
                    )}
                    <span className="grow left">
                      <b>
                        {catName} · {info.warning}
                      </b>
                      <small className="numeric">
                        {rp(info.used)} / {rp(b.amount)} ({Math.floor(info.percent)}%)
                      </small>
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {slots.length > 0 && (
          <div className="drawer-section">
            <h3>Kegiatan 7 hari ke depan</h3>
            <div className="drawer-list">
              {slots.map((s) => (
                <AgendaLine slot={s} key={s.row.id + s.occ} withDate />
              ))}
            </div>
          </div>
        )}

        {!slots.length && !warnings.length && <Empty>Tidak ada pengingat 7 hari ke depan.</Empty>}

        <div className="drawer-foot">
          <Link to="/pengaturan" className="text-action" onClick={() => open()}>
            Atur notifikasi browser
          </Link>
        </div>
      </div>
    </Drawer>
  )
}

export function Dialogs() {
  const v = useUI((s) => s.view)
  if (!v) return null
  switch (v) {
    case 'custom':
      return <Customize />
    case 'quick':
      return <Quick />
    case 'search':
      return <Quick search />
    case 'alerts':
      return <Alerts />
    case 'tour':
      return (
        <Modal
          title="Mulai memakai DailyHub"
          onClose={() => {
            void configure({ welcome: false })
            open()
          }}
        >
          <Intro />
        </Modal>
      )
    case 'focus':
      return <Focus />
    case 'data':
      return <Exchange />
  }
  const { row, kind, prefill } = v
  switch (kind) {
    case 'event':
      return <EventForm {...v} row={row?.kind === kind ? row : undefined} />
    case 'task':
      return <TaskForm row={row?.kind === kind ? row : undefined} />
    case 'note':
      return <Editor row={row?.kind === kind ? row : undefined} />
    case 'tx':
    case 'wallet':
    case 'category':
    case 'budget':
    case 'goal':
    case 'debt':
      return <FinanceForm kind={kind} prefill={prefill} row={row?.kind === kind ? row : undefined} />
    default:
      return null
  }
}
