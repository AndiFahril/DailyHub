import { Combo } from '../../components/ui/Combo'
import { t as label } from '@dailyhub/shared/i18n'
import { useState } from 'react'
import { Ordered, SortArea, SortList, rank, shift, type Target } from '../../components/ui/Sortable'
import { Pin, Timer, CalendarClock, ArchiveRestore } from 'lucide-react'
import { addDays } from '@dailyhub/shared/domain/civil'
import { type Task, statuses, levels } from '@dailyhub/shared/domain/schema'
import { commit, edit, open, useLedger, movePreference } from '../../data/store'
import { day, fmt } from '@dailyhub/shared/i18n'
import {
  Button,
  Panel,
  Tabs,
  Empty,
  Select,
  History,
  IconButton,
  PageTitle,
} from '../../components/ui/kit'
import { TaskLine } from './task'
import './notes.css'

const views = ['Daftar', 'Kanban', 'Eisenhower'] as const
const sections = ['Aktif', 'Disematkan', 'Arsip', 'Sampah'] as const

function Card({ r }: { r: Task }) {
  const doneSub = r.list.filter((s) => s.done).length
  return (
    <div className="task-card stack">
      <div className="between task-card-top">
        {r.folder ? <span className="pill">{r.folder}</span> : <span />}
        <span className={'priority level' + levels.indexOf(r.priority)}>{r.priority}</span>
      </div>
      <button className="left task-card-title" onClick={() => edit(r)}>
        <b>{r.name}</b>
      </button>
      <div className="between task-card-foot">
        <small className={r.due && r.due < day() && r.status !== 'Done' ? 'negative' : ''}>
          {r.due ? fmt(r.due, 'd MMM') : 'Tanpa tenggat'} · {r.estimate} mnt
          {r.list.length > 0 ? ` · ${doneSub}/${r.list.length}` : ''}
        </small>
        <IconButton label="Jadwalkan" onClick={() => open({ kind: 'event', task: r.id })}>
          <CalendarClock size={16} />
        </IconButton>
      </div>
      {r.tags.length > 0 && (
        <div className="row wrap">
          {r.tags.map((x, i) => (
            <span key={i} className="pill">
              #{x}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

const labels = [
  'Kerjakan · penting & mendesak',
  'Jadwalkan · penting',
  'Delegasikan · mendesak',
  'Tunda / abaikan',
]

function Board({ tasks, matrix = false }: { tasks: Task[]; matrix?: boolean }) {
  const cutoff = day(addDays(new Date(), 1))
  const group = (r: Task) =>
    matrix
      ? String(r.quadrant ?? (r.priority === 'Tinggi' ? 0 : 2) + (r.due && r.due <= cutoff ? 0 : 1))
      : r.status
  const keys = matrix ? labels.map((_, i) => String(i)) : [...statuses]
  function move(target: Target) {
    const { from, to, group: dest, end } = target
    const card = tasks.find((t) => t.id === from)
    if (!card || !keys.includes(dest)) return
    const area = tasks.filter((t) => group(t) === dest)
    const next = matrix
      ? { ...card, quadrant: Number(dest) }
      : { ...card, status: statuses.find((s) => s === dest) ?? card.status }
    const order = area.filter((t) => t.id !== from)
    order.splice(end ? order.length : area.findIndex((t) => t.id === to), 0, next)
    const members = new Set(order.map((t) => t.id))
    const others = tasks.filter((t) => !members.has(t.id))
    rank(
      [...order, ...others].map((r, i) =>
        r.id === from && i === card.position ? { ...r, position: undefined } : r,
      ),
    )
  }
  return (
    <SortArea onMove={move}>
      <div className={matrix ? 'matrix' : 'lanes'}>
        {keys.map((k, i) => {
          const items = tasks.filter((t) => group(t) === k),
            title = matrix ? labels[i] : label[statuses[i]]
          return (
            <SortList
              key={k}
              items={items}
              group={k}
              title={title}
              heading={
                <div className="between lane-head">
                  <h3>{title}</h3>
                  <span className="lane-count">{items.length}</span>
                </div>
              }
              className="lane stack"
            >
              {(r) => <Card r={r} />}
            </SortList>
          )
        })}
      </div>
    </SortArea>
  )
}

export function plain(html: string) {
  const div = document.createElement('template')
  div.innerHTML = html
  return div.content.textContent ?? ''
}

export default function Notes() {
  const { data, prefs } = useLedger(),
    [view, choose] = useState<(typeof views)[number]>('Daftar'),
    [section, set] = useState<(typeof sections)[number]>('Aktif'),
    [q, search] = useState(''),
    [folder, pick] = useState('')
  const all = [...data.note, ...data.task]
  const folders = [...new Set(all.map((x) => x.folder))].filter(Boolean)
  const sortedFolders = [...new Set([...(prefs.folderOrder ?? []), ...folders])]
    .filter((x) => folders.includes(x))
    .map((name) => ({ id: name, name }))
  const rows = all
    .filter(
      (x) =>
        (!folder || x.folder === folder) &&
        (section === 'Sampah'
          ? !!x.deleted
          : !x.deleted &&
            (section === 'Arsip' ? x.archived : !x.archived && (section !== 'Disematkan' || x.pin))) &&
        [
          x.name,
          x.folder,
          ...x.tags,
          x.kind === 'note' ? plain(x.html) : x.details + ' ' + x.list.map((s) => s.text).join(' '),
        ]
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort(
      (a, b) =>
        a.kind.localeCompare(b.kind) ||
        (a.kind === 'note' ? Number(b.pin) - Number(a.pin) : 0) ||
        (a.position ?? Infinity) - (b.position ?? Infinity) ||
        b.updated - a.updated,
    )
  const tasks = rows.filter((x) => x.kind === 'task'),
    notes = rows.filter((x) => x.kind === 'note')
  const openTasks = tasks.filter((x) => x.status !== 'Done').length
  const doneTasks = tasks.length - openTasks

  return (
    <>
      <PageTitle
        title="Catatan & Tugas"
        detail={openTasks + ' tugas terbuka · ' + notes.length + ' catatan'}
      >
        <Button className="primary" onClick={() => open('focus')}>
          <Timer />
          Fokus
        </Button>
      </PageTitle>
      <div className="stack space">
        <div className="notes-bar">
          <div className="toolbar wrap">
            <input
              type="search"
              placeholder="Cari isi, judul, tag…"
              aria-label="Cari catatan dan tugas"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
            <Combo
              label="Folder"
              compact
              value={folder}
              items={[{ id: '', name: 'Semua folder' }, ...sortedFolders]}
              onPick={pick}
            />
            <Select
              label=""
              aria-label="Bagian"
              options={sections}
              value={section}
              onChange={(e) => set(e.target.value as typeof section)}
            />
            <History />
          </div>
          {section !== 'Sampah' && <Tabs items={views} value={view} onChange={choose} />}
        </div>

        {folders.length > 1 && (
          <details className="folders">
            <summary>Atur urutan folder</summary>
            <SortArea
              onMove={(target) =>
                movePreference(
                  'folderOrder',
                  shift(sortedFolders, target).map((x) => x.name),
                )
              }
            >
              <SortList items={sortedFolders}>
                {(x) => (
                  <button className="left" onClick={() => pick(x.id)}>
                    {x.name}
                  </button>
                )}
              </SortList>
            </SortArea>
          </details>
        )}

        {section === 'Sampah' ? (
          <>
            <div className="trash-banner">Item di sampah disimpan 30 hari sebelum dihapus permanen.</div>
            <Panel title={`Item Terhapus (${rows.length})`}>
              {rows.map((r) => (
                <div key={r.id} className="between line trash-row">
                  <div className="trash-row-main">
                    <span className="pill">{r.kind === 'task' ? 'Tugas' : 'Catatan'}</span>
                    <span className="left">
                      <b>{r.name}</b>
                      {r.folder && <small>{r.folder}</small>}
                    </span>
                  </div>
                  <Button onClick={() => commit([{ ...r, deleted: undefined, archived: false }])}>
                    <ArchiveRestore size={16} />
                    Pulihkan
                  </Button>
                </div>
              ))}
              {!rows.length && <Empty>Sampah kosong.</Empty>}
            </Panel>
          </>
        ) : (
          <>
            {view === 'Daftar' ? (
              <div className="panel">
                <div className="between notes-panel-head">
                  <h2>Daftar Tugas</h2>
                  <small>
                    {openTasks} terbuka · {doneTasks} selesai
                  </small>
                </div>
                <Ordered items={tasks}>{(r) => <TaskLine r={r} tools />}</Ordered>
                {!tasks.length && (
                  <Empty
                    action={
                      <button className="text-action" onClick={() => open({ kind: 'task' })}>
                        Tambah tugas
                      </button>
                    }
                  >
                    Belum ada tugas.
                  </Empty>
                )}
              </div>
            ) : view === 'Kanban' ? (
              <Board tasks={tasks} />
            ) : (
              <Board matrix tasks={tasks.filter((x) => x.status !== 'Done')} />
            )}

            <div className="between notes-section-head">
              <h2>Catatan ({notes.length})</h2>
            </div>
            <SortArea
              onMove={(target) => {
                const next = shift(notes, target)
                const from = notes.find((x) => x.id === target.from)
                const to = notes.find((x) => x.id === target.to)
                rank(
                  next.map((x) =>
                    x.id === from?.id && to && from.pin !== to.pin
                      ? { ...x, pin: to.pin, position: undefined }
                      : x,
                  ),
                )
              }}
            >
              <SortList className="note-grid" items={notes}>
                {(r) => (
                  <>
                    <button
                      className="note-pin icon btn"
                      aria-label={(r.pin ? 'Lepas sematan ' : 'Sematkan ') + r.name}
                      aria-pressed={r.pin}
                      onClick={() => commit([{ ...r, pin: !r.pin }])}
                    >
                      <Pin size={16} />
                    </button>
                    <button
                      key={r.id}
                      className={'panel note-card left ' + (r.pin ? 'is-pinned' : '')}
                      onClick={() => edit(r)}
                    >
                      <div className="note-card-meta">
                        {r.folder && <span className="pill">{r.folder}</span>}
                        <small>{fmt(r.updated, 'd MMM yyyy')}</small>
                      </div>
                      <h3>
                        {r.pin && <Pin size={15} />} {r.name}
                      </h3>
                      <p>{plain(r.html).slice(0, 180)}</p>
                      {r.tags.length > 0 && (
                        <div className="note-card-tags">
                          {r.tags.map((t) => (
                            <span key={t} className="pill">
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                    </button>
                  </>
                )}
              </SortList>
            </SortArea>
            {!notes.length && (
              <Empty
                action={
                  <button className="text-action" onClick={() => open({ kind: 'note' })}>
                    Tulis catatan
                  </button>
                }
              >
                Belum ada catatan.
              </Empty>
            )}
          </>
        )}
      </div>
    </>
  )
}
