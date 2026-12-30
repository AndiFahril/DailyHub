import { defaultColor } from '../../styles/palette'
import { Extras, AutoArea } from '../../components/ui/Extras'
import { Combo } from '../../components/ui/Combo'
import { MapPin, Tag, Repeat, Link2, Bell, NotebookPen, ListChecks, Globe } from 'lucide-react'
import { weekday, alarmOptions, zones, rounded, occurrence } from './fields'
import { useMemo, useState } from 'react'
import { addDays, addHours, addMinutes, differenceInCalendarDays } from '@dailyhub/shared/domain/civil'
import { day, stamp, csvList } from '@dailyhub/shared/i18n'
import { type Appointment, frequencies, schema, todayZone, uid } from '@dailyhub/shared/domain/schema'
import { commit, open, useLedger } from '../../data/store'
import {
  validTime,
  schedule,
  overlaps,
  expand,
  revise,
  scopes,
  type Scope,
} from '@dailyhub/shared/domain/calendar'
import {
  Input,
  Select,
  DatePicker,
  TimePicker,
  FormEnd,
  Check,
  Checklist,
  Modal,
} from '../../components/ui/kit'
import { useSubmit, read } from '../../components/ui/submit'
export default function EventForm({
  row: r,
  occ,
  start,
  end,
  task,
}: {
  row?: Appointment
  occ?: string
  start?: string
  end?: string
  task?: string
}) {
  const { data } = useLedger(),
    linked = data.task.find((x) => x.id === (task ?? r?.task))
  const repeating = r && r.freq !== 'Tidak' && occ
  const [scope, setScope] = useState<Scope>(repeating ? scopes[0] : scopes[2])
  const single = repeating && scope === scopes[0]
  const range = r && occ ? occurrence(r, occ) : r
  const initial = start ?? range?.start ?? rounded()
  const [a, setA] = useState(initial),
    [b, setB] = useState(
      end ??
        range?.end ??
        stamp(linked?.estimate ? addMinutes(initial, linked.estimate) : addHours(initial, 1)),
    )
  const [all, setAll] = useState(
      r?.allDay ?? (!!start?.endsWith('T00:00') && !!end?.endsWith('T00:00')),
    ),
    [zone, setZone] = useState(r?.zone ?? todayZone)
  const [freq, setFreq] = useState(r?.freq ?? frequencies[0]),
    [list, setList] = useState(r?.list ?? linked?.list ?? [])
  const current = useMemo(() => {
    const start = all ? a.slice(0, 10) + 'T00:00' : a,
      end = all ? b.slice(0, 10) + 'T00:00' : b
    if (!a || !b || end <= start || !zone || !start.match(/T\d\d:\d\d$/) || !end.match(/T\d\d:\d\d$/))
      return
    const draft = schema.safeParse({
      kind: 'event',
      start,
      end,
      zone,
      allDay: all,
      id: 'draft',
      name: 'draft',
      alerts: [],
      days: [],
      color: defaultColor(),
      category: '',
      location: '',
      people: '',
      details: '',
      link: '',
      list: [],
      freq: 'Tidak',
    })
    if (!draft.success || draft.data.kind !== 'event' || !validTime(draft.data)) return
    const slot = expand(draft.data, day(addDays(a, -2)), day(addDays(b, 2)))[0]
    if (!slot) return
    return schedule(data, day(slot.start), day(slot.end))
      .filter((x) => x.row.id !== r?.id && overlaps(slot, x))
      .map((s) => s.row.name)
  }, [a, b, all, zone, data, r])
  async function remove() {
    if (!r || !confirm('Hapus kegiatan sesuai pilihan?')) return
    const changes = revise(r, null, occ ?? day(r.start), scope, uid())
    await commit(changes.rows, changes.remove, 'Kegiatan dihapus')
    open()
  }
  const { submit, feedback } = useSubmit(async (fd) => {
    const get = (k: string) => read(fd, k)
    const draft = schema.parse({
      kind: 'event',
      id: r?.id ?? uid(),
      name: get('name'),
      details: get('details'),
      location: get('location'),
      category: get('category'),
      people: get('people'),
      link: get('link'),
      color: get('color'),
      list,
      zone,
      task: task ?? r?.task,
      allDay: all,
      start: all ? a.slice(0, 10) + 'T00:00' : a,
      end: all ? b.slice(0, 10) + 'T00:00' : b,
      days: fd.getAll('days').map(Number),
      freq: single ? 'Tidak' : freq,
      interval: Math.max(1, Math.round(Number(get('interval')) || 1)),
      until: get('until'),
      except: csvList(get('except')),
      alerts: fd.getAll('alerts').map(Number),
      demo: r?.demo,
    }) as Appointment
    if (!validTime(draft))
      throw Error('Waktu lokal tidak tersedia. Periksa zona waktu dan pergantian DST.')
    const changes = r
      ? revise(r, draft, occ ?? day(r.start), scope, uid())
      : { rows: [draft], remove: [] }
    const related = linked ? { ...linked, related: changes.rows.at(-1)!.id } : null
    await commit(related ? [...changes.rows, related] : changes.rows, changes.remove)
  })
  return (
    <Modal wide title={r ? 'Ubah kegiatan' : 'Tambah kegiatan'}>
      <form className="form-grid" onSubmit={submit}>
        {repeating && r && (
          <div className="span event-scope">
            <Select
              label="Terapkan pada"
              options={scopes}
              value={scope}
              onChange={(e) => {
                const next = e.target.value as Scope
                setScope(next)
                const dates = next === scopes[2] ? r : occurrence(r, occ)
                setA(dates.start)
                setB(dates.end)
              }}
            />
          </div>
        )}
        <div className="span">
          <Input label="Judul kegiatan" name="name" required defaultValue={r?.name ?? linked?.name} />
        </div>
        <DatePicker
          label="Mulai"
          required
          value={a.slice(0, 10)}
          onChange={(e) => {
            if (!e.target.value) return
            const delta = differenceInCalendarDays(e.target.value, a.slice(0, 10))
            setA(e.target.value + a.slice(10))
            setB(day(addDays(b.slice(0, 10), delta)) + b.slice(10))
          }}
        />
        {!all && (
          <TimePicker
            label="Jam mulai"
            required
            value={a.slice(11)}
            onChange={(e) => setA(a.slice(0, 11) + e.target.value)}
          />
        )}
        <DatePicker
          label={all ? 'Selesai (eksklusif)' : 'Selesai'}
          required
          value={b.slice(0, 10)}
          onChange={(e) => {
            if (e.target.value) setB(e.target.value + b.slice(10))
          }}
        />
        {!all && (
          <TimePicker
            label="Jam selesai"
            required
            value={b.slice(11)}
            onChange={(e) => setB(b.slice(0, 11) + e.target.value)}
          />
        )}
        <Check
          label="Seluruh hari"
          checked={all}
          onChange={() => {
            if (!all) {
              setA(a.slice(0, 10) + 'T00:00')
              setB(
                (a.slice(0, 10) === b.slice(0, 10) ? day(addDays(a.slice(0, 10), 1)) : b.slice(0, 10)) +
                  'T00:00',
              )
            }
            setAll(!all)
          }}
        />
        {current && current.length > 0 && (
          <p role="status" className="span warning">
            Jadwal bentrok dengan {current.slice(0, 4).join(', ')}. Anda tetap bisa menyimpan.
          </p>
        )}
        <Extras
          fields={[
            [
              'Zona waktu',
              Globe,
              <Combo
                label="Zona waktu"
                items={zones.map((id) => ({ id, name: id }))}
                value={zone}
                onPick={setZone}
                clear={false}
              />,
              zone !== todayZone,
            ],
            [
              'Lokasi dan peserta',
              MapPin,
              <>
                <Input label="Lokasi" name="location" defaultValue={r?.location} />
                <Input label="Peserta" name="people" defaultValue={r?.people} />
              </>,
              !!(r?.location || r?.people),
            ],
            [
              'Kategori dan warna',
              Tag,
              <>
                <Combo
                  label="Kategori"
                  name="category"
                  initial={r?.category}
                  items={[...new Set(data.event.map((e) => e.category).filter(Boolean))].map((id) => ({
                    id,
                    name: id,
                  }))}
                  free
                />
                <Input
                  label="Warna"
                  name="color"
                  type="color"
                  defaultValue={r?.color ?? defaultColor()}
                />
              </>,
              !!r?.category,
            ],
            !single && [
              'Pengulangan',
              Repeat,
              <>
                <Select
                  label="Berulang"
                  options={frequencies}
                  value={freq}
                  onChange={(e) => setFreq(e.target.value as typeof freq)}
                />
                {freq !== 'Tidak' && (
                  <>
                    <Input
                      label="Interval"
                      name="interval"
                      type="number"
                      min="1"
                      defaultValue={r?.interval ?? 1}
                    />
                    <DatePicker label="Hingga" name="until" defaultValue={r?.until} />
                    <Input
                      label="Kecuali (YYYY-MM-DD, …)"
                      name="except"
                      defaultValue={r?.except.join(', ')}
                    />
                  </>
                )}
                {freq === 'Mingguan' && (
                  <div className="row wrap span">
                    {weekday.map((d, i) => (
                      <Check
                        label={d}
                        key={d}
                        name="days"
                        value={i}
                        defaultChecked={r?.days.includes(i)}
                      />
                    ))}
                  </div>
                )}
              </>,
              freq !== 'Tidak',
            ],
            [
              'Tautan kegiatan',
              Link2,
              <>
                <Input label="Tautan" name="link" type="url" defaultValue={r?.link} />
                {r?.link && (
                  <a href={r.link} target="_blank" rel="noreferrer">
                    Buka tautan
                  </a>
                )}
              </>,
              !!r?.link,
            ],
            [
              'Pengingat',
              Bell,
              <fieldset className="span stack">
                <legend>Pengingat sebelum mulai</legend>
                <div className="row wrap">
                  {alarmOptions.map((x, i) => (
                    <Check
                      key={x}
                      name="alerts"
                      label={['Tepat waktu', '5 mnt', '10 mnt', '30 mnt', '1 jam', '1 hari'][i]}
                      value={x}
                      defaultChecked={r ? r.alerts.includes(x) : x === 10}
                    />
                  ))}
                </div>
              </fieldset>,
              r ? !!r.alerts.length : true,
            ],
            [
              'Deskripsi kegiatan',
              NotebookPen,
              <AutoArea label="Deskripsi" name="details" initial={r?.details} />,
              !!r?.details,
            ],
            [
              'Daftar periksa',
              ListChecks,
              <div className="span">
                <h3>Daftar periksa</h3>
                <Checklist items={list} change={setList} />
              </div>,
              !!list.length,
            ],
          ]}
        />
        <FormEnd
          invalid={
            current === undefined
              ? 'Periksa urutan jam mulai dan selesai, tanggal, serta zona waktu.'
              : undefined
          }
          row={r}
          del={remove}
          {...feedback}
        />
      </form>
    </Modal>
  )
}
