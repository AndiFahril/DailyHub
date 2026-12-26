import { lazy, useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays } from '@dailyhub/shared/domain/civil'
import {
  Bell,
  BookOpen,
  CalendarPlus,
  FileUp,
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
    ['tx', Wallet],
    ['event', CalendarPlus],
    ['task', ListPlus],
    ['note', BookOpen],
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
        {search && (
          <div className="row">
            <Search />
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
          </div>
        )}
        <div className="commands">
          {cmds
            .filter(([k]) => match('Tambah ' + t[k]))
            .map(([k, I]) => (
              <button key={k} className="command line" onClick={() => open({ kind: k })}>
                <I />
                Tambah {t[k]}
              </button>
            ))}
          {search && match(t.home) && (
            <Link className="command line" to="/" onClick={() => open()}>
              {t.home}
            </Link>
          )}
          {search && match('Pengaturan') && (
            <Link className="command line" to="/pengaturan" onClick={() => open()}>
              <Settings />
              Pengaturan
            </Link>
          )}
          {search && match('Impor Ekspor') && (
            <button className="command line" onClick={() => open('data')}>
              <FileUp />
              Impor / Ekspor
            </button>
          )}
          {search &&
            q &&
            items.map((r) => {
              const title =
                r.kind === 'budget'
                  ? (data.category.find((c) => c.id === r.category)?.name ?? r.name)
                  : r.name
              return (
                <button className="command line" key={r.id} onClick={() => edit(r)}>
                  <small>{t[r.kind]}</small>
                  <span className="grow left">{title}</span>
                  {r.kind === 'tx' && (
                    <small className="numeric">
                      {rp(r.amount)} · {fmt(r.start, 'd MMM')}
                    </small>
                  )}
                </button>
              )
            })}
          {search && q && !items.length && <small>Tidak ada entri yang cocok.</small>}
        </div>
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
      <p>Centang untuk menampilkan, lalu atur urutan.</p>
      {keys.map((k, i) => (
        <div className="line" key={k}>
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
          <IconButton label={'Naikkan ' + widgets[k]} disabled={!i} onClick={() => move(i, i - 1)}>
            <ChevronUp />
          </IconButton>
          <IconButton
            label={'Turunkan ' + widgets[k]}
            disabled={i === keys.length - 1}
            onClick={() => move(i, i + 1)}
          >
            <ChevronDown />
          </IconButton>
        </div>
      ))}
      <Button onClick={() => void configure({ hidden: defaultHidden, order: [] })}>
        Kembalikan bawaan
      </Button>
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
        {warnings.map((b) => (
          <button key={b.id} className="line" onClick={() => edit(b)}>
            <Bell />
            {b.name} · {budget(b, data.tx).warning}
          </button>
        ))}
        {slots.map((s) => (
          <AgendaLine slot={s} key={s.row.id + s.occ} withDate />
        ))}
        {!slots.length && !warnings.length && <Empty>Tidak ada pengingat 7 hari ke depan.</Empty>}
        <Link to="/pengaturan" className="text-action" onClick={() => open()}>
          Atur notifikasi browser
        </Link>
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
  const { row, kind } = v
  switch (kind) {
    case 'event':
      return <EventForm {...v} row={row?.kind === kind ? row : undefined} />
    case 'task':
      return <TaskForm row={row?.kind === kind ? row : undefined} />
    case 'note':
      return <Editor row={row?.kind === kind ? row : undefined} />
    default:
      return (
        <FinanceForm
          kind={kind}
          row={
            row && row.kind !== 'event' && row.kind !== 'task' && row.kind !== 'note' ? row : undefined
          }
        />
      )
  }
}
