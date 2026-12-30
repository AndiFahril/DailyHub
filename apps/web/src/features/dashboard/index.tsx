import { useMemo, useState, memo, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SortArea, SortList, shift } from '../../components/ui/Sortable'
import { CalendarDays, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { addDays, startOfMonth } from '@dailyhub/shared/domain/civil'
import { schedule } from '@dailyhub/shared/domain/calendar'
import { rangeFor, periods, within, change, type Period } from '@dailyhub/shared/domain/period'
import { levels } from '@dailyhub/shared/domain/schema'
import { goal } from '@dailyhub/shared/domain/finance'
import { calcEnergy, summarizeDay } from '@dailyhub/shared/domain/health'
import { day, month, fmt, rp } from '@dailyhub/shared/i18n'
import { useLedger, movePreference, open, edit } from '../../data/store'
import { Button, PageTitle, Panel, DatePicker, Empty } from '../../components/ui/kit'
import { AgendaPreview, TrackPreview } from './Preview'
import { Flow, Donut, Heatmap, Trend, breakdown } from './Charts'
import { Metrics } from './Metrics'
import { widgets, ordered } from './widgets'
import './dashboard.css'

function more(to: string) {
  return (
    <Link className="text-action" to={to}>
      Lihat semua
    </Link>
  )
}

function quickAction(label: string, onClick: () => void) {
  return (
    <button className="text-action" onClick={onClick}>
      {label}
    </button>
  )
}

function greeting(name: string) {
  const h = new Date().getHours()
  const salutation =
    h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 19 ? 'Selamat sore' : 'Selamat malam'
  const first = name.trim().split(/\s+/)[0]
  return first ? `${salutation}, ${first}` : salutation
}

const Dashboard = memo(function Dashboard() {
  const { data, prefs } = useLedger(),
    now = day()
  const [period, set] = useState<Period>('Bulan ini'),
    [dates, custom] = useState([day(startOfMonth(now)), now])
  const { from, to, previous, until } = rangeFor(period, now, dates)
  const entries = data.tx
  const rows = useMemo(() => within(entries, from, to), [entries, from, to]),
    prior = useMemo(() => within(entries, previous, until), [entries, previous, until])
  const items = breakdown(rows, data.category),
    before = breakdown(prior, data.category)
  const slots = useMemo(() => schedule(data, now, day(addDays(now, 7))), [data, now])
  const today = slots.filter((s) => day(s.start) <= now),
    next = slots.filter((s) => day(s.start) > now)
  const tasks = data.task
    .filter((x) => x.status !== 'Done' && !x.deleted && !x.archived)
    .sort(
      (a, b) =>
        levels.indexOf(a.priority) - levels.indexOf(b.priority) ||
        (a.due || 'z').localeCompare(b.due || 'z'),
    )
  const bills = data.debt
    .filter((r) => goal(r, now).remaining > 0)
    .sort((a, b) => a.due.localeCompare(b.due))
  const budgets = data.budget.filter((b) => b.month === month(to))
  const order = ordered(prefs)
  const chartsEmpty = !rows.length && !items.length
  const collapseCharts =
    chartsEmpty && !prefs.hidden.includes('flow') && !prefs.hidden.includes('categories')
  const agendaTasksEmpty =
    !today.length && !tasks.length && !prefs.hidden.includes('today') && !prefs.hidden.includes('tasks')
  const visible = order.filter(
    (x) =>
      !prefs.hidden.includes(x) &&
      !(collapseCharts && x === 'categories') &&
      !(agendaTasksEmpty && x === 'tasks'),
  )

  const parts: Record<string, ReactNode> = {
    summary: (
      <Metrics
        entries={entries}
        wallets={data.wallet}
        rows={rows}
        previous={prior}
        to={to}
        until={until}
      />
    ),
    flow: collapseCharts ? (
      <Panel title="Arus kas & kategori">
        <Empty action={quickAction('Catat transaksi pertama', () => open({ kind: 'tx' }))}>
          Belum ada transaksi pada periode ini.
        </Empty>
      </Panel>
    ) : (
      <Flow rows={rows} from={from} to={to} />
    ),
    categories: <Donut items={items} />,
    today: agendaTasksEmpty ? (
      <Panel title="Agenda & tugas hari ini" action={more('/kalender')}>
        <div className="two-col-empty">
          <Empty action={quickAction('Tambah kegiatan', () => open({ kind: 'event' }))}>
            Tidak ada agenda hari ini.
          </Empty>
          <Empty action={quickAction('Tambah tugas', () => open({ kind: 'task' }))}>
            Tidak ada tugas aktif.
          </Empty>
        </div>
      </Panel>
    ) : (
      <Panel title="Agenda hari ini" action={more('/kalender')}>
        {today.length ? (
          today.slice(0, 3).map((s) => <AgendaPreview key={s.row.id + s.occ} slot={s} />)
        ) : (
          <Empty action={quickAction('Tambah kegiatan', () => open({ kind: 'event' }))}>
            Tidak ada agenda hari ini.
          </Empty>
        )}
      </Panel>
    ),
    tasks: (
      <Panel title="Tugas prioritas" action={more('/catatan')}>
        {tasks.length ? (
          tasks.slice(0, 3).map((r) => {
            const meta = [r.folder, r.estimate ? `Estimasi ${r.estimate} mnt` : '']
              .filter(Boolean)
              .join(' · ')
            const dueLabel = r.due ? (r.due === now ? 'Hari ini' : fmt(r.due, 'd MMM')) : ''
            return (
              <button key={r.id} className="line preview task-preview" onClick={() => edit(r)}>
                <span className="grow left task-preview-main">
                  <b>{r.name}</b>
                  {meta && <small>{meta}</small>}
                </span>
                <span className="row task-preview-meta">
                  <span className={'priority level' + levels.indexOf(r.priority)}>{r.priority}</span>
                  {dueLabel && (
                    <small className={'numeric ' + (r.due < now ? 'negative' : '')}>{dueLabel}</small>
                  )}
                </span>
              </button>
            )
          })
        ) : (
          <Empty action={quickAction('Tambah tugas', () => open({ kind: 'task' }))}>
            Tidak ada tugas aktif.
          </Empty>
        )}
      </Panel>
    ),
    budget: (
      <Panel title="Anggaran" action={more('/keuangan/budget')}>
        {budgets.length ? (
          budgets.slice(0, 3).map((x) => <TrackPreview key={x.id} r={x} />)
        ) : (
          <Empty action={quickAction('Buat anggaran', () => open({ kind: 'budget' }))}>
            Belum ada anggaran {fmt(to, 'MMMM')}.
          </Empty>
        )}
      </Panel>
    ),
    saving: (
      <Panel title="Target tabungan" action={more('/keuangan/goal')}>
        {data.goal.length ? (
          data.goal.slice(0, 3).map((x) => <TrackPreview key={x.id} r={x} />)
        ) : (
          <Empty action={quickAction('Tambah target', () => open({ kind: 'goal' }))}>
            Belum ada target tabungan.
          </Empty>
        )}
      </Panel>
    ),
    health: (() => {
      const todayHabit = data.daily_habits.find((h) => h.date === now)
      const healthProfile = data.user_health_profile[0]
      const healthEnergy = healthProfile ? calcEnergy(healthProfile, data.weight_logs) : undefined
      const todayFood = summarizeDay(
        data.food_logs.filter((l) => l.date === now),
        healthEnergy,
      )
      const waterMl = todayHabit?.water_ml ?? 0
      const waterTarget = healthProfile?.water_target_ml ?? 2500
      return (
        <Panel title="Kesehatan hari ini" action={more('/kesehatan')}>
          <div className="health-dash-grid">
            <div className="health-dash-row">
              <span>Asupan kalori</span>
              <b className="numeric">
                {todayFood.calories.toLocaleString('id-ID')}
                {healthEnergy
                  ? ` / ${healthEnergy.calorieTarget.toLocaleString('id-ID')} kkal`
                  : ' kkal'}
              </b>
            </div>
            <div className="health-dash-row">
              <span>Air putih</span>
              <b className="numeric">
                {(waterMl / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} /{' '}
                {(waterTarget / 1000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} L
              </b>
            </div>
            <div className="health-dash-row">
              <span>Tidur</span>
              <b className="numeric">
                {todayHabit?.sleep_duration_hours != null
                  ? `${todayHabit.sleep_duration_hours.toLocaleString('id-ID')} jam`
                  : 'Belum dicatat'}
              </b>
            </div>
            <div className="health-dash-row">
              <span>Aktivitas</span>
              <b className="numeric">
                {todayHabit?.workout_done
                  ? 'Latihan selesai'
                  : todayHabit?.steps_count
                    ? `${todayHabit.steps_count.toLocaleString('id-ID')} langkah`
                    : 'Belum dicatat'}
              </b>
            </div>
          </div>
        </Panel>
      )
    })(),
    trend: <Trend rows={entries} to={to} />,
    heat: <Heatmap rows={entries} to={to} />,
    largest: (
      <Panel title="5 pengeluaran terbesar" action={more('/keuangan')}>
        {items.length ? (
          rows
            .filter((x) => x.type === 'Pengeluaran')
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 5)
            .map((x) => (
              <button key={x.id} className="between line" onClick={() => edit(x)}>
                <b className="left">{x.name}</b>
                <span className="numeric">{rp(x.amount)}</span>
              </button>
            ))
        ) : (
          <Empty action={quickAction('Catat pengeluaran', () => open({ kind: 'tx' }))}>
            Belum ada pengeluaran.
          </Empty>
        )}
      </Panel>
    ),
    next: (
      <Panel title="Agenda 7 hari" action={more('/kalender')}>
        {next.length ? (
          next.slice(0, 3).map((x) => <AgendaPreview key={x.row.id + x.occ} slot={x} later />)
        ) : (
          <Empty action={quickAction('Tambah kegiatan', () => open({ kind: 'event' }))}>
            Tidak ada agenda 7 hari ke depan.
          </Empty>
        )}
      </Panel>
    ),
    bills: (
      <Panel title="Tagihan" action={more('/keuangan/debt')}>
        {bills.length ? (
          bills.slice(0, 3).map((x) => (
            <button className="line" key={x.id} onClick={() => edit(x)}>
              <span className="grow left">
                <b>{x.name}</b>
                <small className={x.due < now ? 'negative' : ''}>
                  {x.type} · {fmt(x.due)}
                </small>
              </span>
              <span className="numeric">{rp(goal(x, now).remaining)}</span>
            </button>
          ))
        ) : (
          <Empty action={quickAction('Catat tagihan', () => open({ kind: 'debt' }))}>
            Tidak ada tagihan aktif.
          </Empty>
        )}
      </Panel>
    ),
    insight: (
      <Panel title="Wawasan">
        {items.length ? (
          items.slice(0, 3).map((x, i) => {
            const delta = change(x.amount, before.find((y) => y.name === x.name)?.amount ?? 0)
            return (
              <div className="line" key={i}>
                <p>
                  {x.name}{' '}
                  {delta === null
                    ? rp(x.amount)
                    : delta === 0
                      ? 'tetap sama'
                      : (delta > 0 ? 'naik ' : 'turun ') +
                        Math.abs(delta).toLocaleString('id-ID') +
                        '% dari periode lalu'}
                  .
                </p>
              </div>
            )
          })
        ) : (
          <Empty>Belum ada data pengeluaran untuk dibandingkan.</Empty>
        )}
      </Panel>
    ),
  }

  const pulseParts = [
    today.length ? `${today.length} agenda hari ini` : null,
    tasks.length ? `${tasks.length} tugas aktif` : null,
    rows.length ? `${rows.length} transaksi ${period.toLowerCase()}` : null,
  ].filter(Boolean)
  const dailyPulse = pulseParts.length
    ? pulseParts.join(' · ')
    : `Belum ada agenda atau transaksi pada ${period.toLowerCase()}.`

  return (
    <>
      <PageTitle title={greeting(prefs.name)} detail={dailyPulse}>
        <label className="btn period">
          <CalendarDays />
          {period}
          <ChevronDown />
          <select aria-label="Periode" value={period} onChange={(e) => set(e.target.value as Period)}>
            {periods.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <Button onClick={() => open('custom')}>
          <SlidersHorizontal />
          Atur widget
        </Button>
      </PageTitle>
      {period === 'Kustom' && (
        <div className="row wrap mb-4">
          <DatePicker
            label="Dari"
            max={dates[1]}
            value={dates[0]}
            onChange={(e) => {
              if (e.target.value && e.target.value <= dates[1]) custom([e.target.value, dates[1]])
            }}
          />
          <DatePicker
            label="Sampai"
            min={dates[0]}
            value={dates[1]}
            onChange={(e) => {
              if (e.target.value && e.target.value >= dates[0]) custom([dates[0], e.target.value])
            }}
          />
        </div>
      )}
      <SortArea
        onMove={(target) =>
          movePreference(
            'order',
            shift(
              order.map((id) => ({ id, name: widgets[id] })),
              target,
            ).map((x) => x.id),
          )
        }
      >
        <SortList
          className="dashboard"
          items={visible.map((id) => ({ id, name: widgets[id] }))}
          styleClass={(x) =>
            'widget w-' +
            x.id +
            ((collapseCharts && x.id === 'flow') || (agendaTasksEmpty && x.id === 'today')
              ? ' w-full'
              : '')
          }
        >
          {(x) => parts[x.id]}
        </SortList>
      </SortArea>
      {!visible.length && (
        <Empty action={quickAction('Atur widget', () => open('custom'))}>
          Semua widget disembunyikan.
        </Empty>
      )}
    </>
  )
})
export default Dashboard
