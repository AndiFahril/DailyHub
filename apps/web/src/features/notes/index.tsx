import { Combo } from '../../components/ui/Combo'
import { t as label } from '@dailyhub/shared/i18n'
import { useState } from 'react'
import { Ordered, SortArea, SortList, rank, shift, type Target } from '../../components/ui/Sortable'
import { Pin, Timer, CalendarClock, ArchiveRestore } from 'lucide-react'
import { addDays } from '@dailyhub/shared/domain/civil'
import { type Task, statuses } from '@dailyhub/shared/domain/schema'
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
  return (
    <div className="task-card stack">
      <div className="between">
        <button className="left grow" onClick={() => edit(r)}>
          <b>{r.name}</b>
        </button>
      </div>
      <small>
        {r.priority} · {r.due ? fmt(r.due) : 'Tanpa tenggat'} · {r.estimate} mnt
      </small>
      <div className="row wrap">
        {r.tags.map((x, i) => (
          <span key={i} className="pill">
            {x}
          </span>
        ))}
        <div className="grow" />
        <IconButton label="Jadwalkan" onClick={() => open({ kind: 'event', task: r.id })}>
          <CalendarClock />
        </IconButton>
      </div>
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
                <h3>
                  {title} · {items.length}
                </h3>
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
  return (
    <>
      <PageTitle
        title="Catatan & Tugas"
        detail={
          tasks.filter((x) => x.status !== 'Done').length +
          ' tugas terbuka · ' +
          notes.length +
          ' catatan'
        }
      >
        <Button onClick={() => open('focus')}>
          <Timer />
          Fokus
        </Button>
      </PageTitle>
      <div className="stack space">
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
          <Panel title="Sampah · disimpan 30 hari">
            {rows.map((r) => (
              <div key={r.id} className="between line">
                {r.name}
                <Button onClick={() => commit([{ ...r, deleted: undefined, archived: false }])}>
                  <ArchiveRestore />
                  Pulihkan
                </Button>
              </div>
            ))}
            {!rows.length && <Empty>Sampah kosong.</Empty>}
          </Panel>
        ) : (
          <>
            <div className="between wrap">
              <h2>Tugas</h2>
              <Tabs items={views} value={view} onChange={choose} />
            </div>
            {view === 'Daftar' ? (
              <div className="panel">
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
            <h2>Catatan</h2>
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
                      <Pin />
                    </button>
                    <button key={r.id} className="panel left stack" onClick={() => edit(r)}>
                      <h3>
                        {r.pin && <Pin size={16} />} {r.name}
                      </h3>
                      <p>{plain(r.html).slice(0, 180)}</p>
                      <small>
                        {r.folder} · {fmt(r.updated)} {r.tags.map((t) => ' #' + t)}
                      </small>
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
