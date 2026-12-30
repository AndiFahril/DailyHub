import { Extras, AutoArea } from '../../components/ui/Extras'
import { Related, Suggest } from '../../components/ui/Combo'
import { Archive, Tag, Folder, Link2, NotebookPen, ListChecks, LayoutGrid } from 'lucide-react'
import { t as label } from '@dailyhub/shared/i18n'
import { useState } from 'react'
import { CalendarClock, Timer, Flag } from 'lucide-react'
import { uid, levels, statuses, organization, type Task, schema } from '@dailyhub/shared/domain/schema'
import { db, commit, open, edit } from '../../data/store'
import { day, fmt, csvList } from '@dailyhub/shared/i18n'
import {
  Input,
  FormEnd,
  DatePicker,
  Select,
  Modal,
  Checklist,
  Check,
  IconButton,
} from '../../components/ui/kit'
import { useSubmit, read } from '../../components/ui/submit'
export function TaskForm({ row: r }: { row?: Task }) {
  const [list, change] = useState(r?.list ?? [])
  const { submit, feedback } = useSubmit(async (fd) => {
    const get = (k: string) => read(fd, k)
    const latest = r ? await db.rows.get(r.id) : null
    await commit([
      schema.parse({
        ...organization(),
        ...r,
        id: r?.id ?? uid(),
        kind: 'task',
        name: get('name'),
        status: get('status'),
        quadrant: get('quadrant') ? Number(get('quadrant')) : undefined,
        priority: get('priority'),
        due: get('due'),
        list,
        estimate: Math.max(0, Math.round(Number(get('estimate')) || 0)),
        seconds: latest?.kind === 'task' ? latest.seconds : 0,
        related: get('related'),
        details: get('details'),
        folder: get('folder'),
        tags: csvList(get('tags')),
        pin: fd.has('pin'),
        archived: fd.has('archived'),
        updated: Date.now(),
      }),
    ])
  })
  return (
    <Modal title={r ? 'Ubah tugas' : 'Tambah tugas'} wide>
      <form className="form-grid" onSubmit={submit}>
        <div className="span">
          <Input label="Judul tugas" name="name" required defaultValue={r?.name} />
        </div>
        <Select label="Status" name="status" defaultValue={r?.status}>
          {statuses.map((s) => (
            <option key={s} value={s}>
              {label[s]}
            </option>
          ))}
        </Select>
        <Select
          label="Prioritas"
          name="priority"
          options={levels}
          defaultValue={r?.priority ?? 'Sedang'}
        />
        <DatePicker name="due" label="Tenggat" defaultValue={r?.due} />
        <Input
          label="Estimasi (menit)"
          name="estimate"
          type="number"
          min="0"
          defaultValue={r?.estimate ?? 30}
        />
        <Extras
          fields={[
            [
              'Folder tugas',
              Folder,
              <Suggest label="Folder" name="folder" initial={r?.folder ?? 'Pribadi'} />,
              !!r?.folder,
            ],
            [
              'Label tugas',
              Tag,
              <Suggest
                label="Label (pisahkan dengan koma)"
                name="tags"
                tags
                initial={r?.tags.join(', ')}
              />,
              !!r?.tags.length,
            ],
            [
              'Tautan terkait',
              Link2,
              <div className="span">
                <Related initial={r?.related} />
              </div>,
              !!r?.related,
            ],
            [
              'Rincian tugas',
              NotebookPen,
              <AutoArea label="Rincian" name="details" initial={r?.details} />,
              !!r?.details,
            ],
            [
              'Subtugas',
              ListChecks,
              <div className="span">
                <h3>Subtugas</h3>
                <Checklist items={list} change={change} />
              </div>,
              !!list.length,
            ],
            [
              'Kuadran',
              LayoutGrid,
              <Select label="Kuadran Eisenhower" name="quadrant" defaultValue={r?.quadrant ?? ''}>
                <option value="">Otomatis</option>
                {['Kerjakan', 'Jadwalkan', 'Delegasikan', 'Pertimbangkan kembali'].map((s, i) => (
                  <option value={i} key={s}>
                    {s}
                  </option>
                ))}
              </Select>,
              r?.quadrant !== undefined,
            ],
            [
              'Sematan dan arsip',
              Archive,
              <>
                <Check label="Sematkan" name="pin" defaultChecked={r?.pin} />
                <Check label="Arsip" name="archived" defaultChecked={r?.archived} />
                {r && (
                  <small className="span">
                    Waktu fokus · {Math.floor(r.seconds / 60)} menit {r.seconds % 60} detik
                  </small>
                )}
              </>,
              r?.pin || r?.archived,
            ],
          ]}
        />
        <FormEnd row={r} {...feedback} />
      </form>
    </Modal>
  )
}
export function toggleTask(r: Task) {
  return commit(
    [{ ...r, status: r.status === 'Done' ? 'Todo' : 'Done', updated: Date.now() }],
    [],
    r.status === 'Done' ? 'Tugas dibuka kembali' : 'Tugas selesai',
  )
}
export function TaskLine({ r, tools = false }: { r: Task; tools?: boolean }) {
  const statusClass =
    r.status === 'Doing' ? 'task-status-doing' : r.status === 'Done' ? 'task-status-done' : ''
  return (
    <div className="line task-line">
      <input
        type="checkbox"
        aria-label={'Selesai ' + r.name}
        checked={r.status === 'Done'}
        onChange={() => toggleTask(r)}
      />
      <button className="grow left" onClick={() => edit(r)}>
        <b className={r.status === 'Done' ? 'line-through' : ''}>{r.name}</b>
        {tools && (
          <small>
            {Math.floor(r.seconds / 60)} / {r.estimate} menit {r.tags.map((x) => ' #' + x)}
          </small>
        )}
      </button>
      {tools && (
        <span className="task-meta-pills">
          {r.folder && <span className="pill">{r.folder}</span>}
          <span className={'pill ' + statusClass}>{label[r.status]}</span>
        </span>
      )}
      <span className={'priority level' + levels.indexOf(r.priority)}>
        <Flag size={13} fill="currentColor" />
        {r.priority}
      </span>
      {r.due && (
        <small className={'task-due ' + (r.due < day() && r.status !== 'Done' ? 'negative' : '')}>
          {r.due === day() ? 'Hari ini' : fmt(r.due, 'd MMM')}
        </small>
      )}
      {tools && (
        <>
          <IconButton label={'Jadwalkan ' + r.name} onClick={() => open({ kind: 'event', task: r.id })}>
            <CalendarClock size={16} />
          </IconButton>
          <IconButton
            label={'Fokus ' + r.name}
            onClick={() => {
              if (!localStorage.getItem('ll-running')) localStorage.setItem('ll-task', r.id)
              open('focus')
            }}
          >
            <Timer size={16} />
          </IconButton>
        </>
      )}
    </div>
  )
}
