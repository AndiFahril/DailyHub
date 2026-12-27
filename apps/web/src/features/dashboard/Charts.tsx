import { useState, type ReactElement } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  BarChart,
  Bar,
} from 'recharts'
import { addMonths, startOfMonth, differenceInCalendarDays } from '@dailyhub/shared/domain/civil'
import { day, fmt, rp, rpCompact } from '@dailyhub/shared/i18n'
import { series } from '@dailyhub/shared/domain/period'
import { sum, totals } from '@dailyhub/shared/domain/finance'
import type { Tx, Item } from '@dailyhub/shared/domain/schema'
import { Panel, Empty, IconButton } from '../../components/ui/kit'
import { open } from '../../data/store'
import { Ellipsis } from 'lucide-react'

export const green = 'var(--chart-green)',
  red = 'var(--chart-red)'

const style = {
  background: 'var(--bg-surface)',
  color: 'var(--text-primary)',
  borderRadius: 10,
  border: '1px solid var(--border-strong)',
  boxShadow: 'var(--overlay)',
  fontFamily: 'var(--ui)',
  fontSize: 12,
  padding: '8px 10px',
}
const tick = { fontFamily: 'var(--ui)', fill: 'var(--text-secondary)', fontSize: 12 }
const amount = (v: unknown) => rp(Number(v))
const short = (n: number) =>
  n >= 1e9
    ? (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M'
    : n >= 1e6
      ? (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt'
      : n >= 1e3
        ? (n / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' rb'
        : String(n)

export function Chart({
  label,
  children,
  height = 224,
}: {
  label: string
  children: ReactElement
  height?: number
}) {
  return (
    <div role="img" aria-label={label} style={{ height, minWidth: 0 }}>
      <ResponsiveContainer
        width="100%"
        height={height}
        minWidth={1}
        initialDimension={{ width: 300, height }}
      >
        {children}
      </ResponsiveContainer>
    </div>
  )
}

export function Legend() {
  return (
    <div className="row legend">
      <span>
        <i style={{ background: green }} />
        Pemasukan
      </span>
      <span>
        <i style={{ background: red }} />
        Pengeluaran
      </span>
    </div>
  )
}

const units = ['Harian', 'Mingguan', 'Bulanan'] as const

export function Flow({ rows, from, to }: { rows: Tx[]; from: string; to: string }) {
  const [unit, set] = useState('Harian')
  const points = series(rows, from, to, unit)
  return (
    <Panel
      title="Arus kas"
      action={
        !rows.length ? undefined : differenceInCalendarDays(to, from) > 100 ? (
          <small>Bulanan</small>
        ) : (
          from !== to && (
            <div className="interval-tabs" role="group" aria-label="Interval arus kas">
              {units.map((opt) => (
                <button key={opt} type="button" aria-pressed={unit === opt} onClick={() => set(opt)}>
                  {opt}
                </button>
              ))}
            </div>
          )
        )
      }
    >
      {!rows.length ? (
        <Empty
          action={
            <button className="text-action" onClick={() => open({ kind: 'tx' })}>
              Catat transaksi pertama
            </button>
          }
        >
          Belum ada transaksi.
        </Empty>
      ) : (
        <>
          <Legend />
          <Chart label="Arus kas pemasukan dan pengeluaran" height={212}>
            {points.length < 7 ? (
              <BarChart data={points} margin={{ top: 10, right: 8, left: 0, bottom: 0 }} barGap={4}>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} tickMargin={8} />
                <YAxis
                  domain={[0, 'auto']}
                  tickFormatter={short}
                  axisLine={false}
                  tickLine={false}
                  tick={tick}
                  width={60}
                  tickMargin={8}
                  tickCount={4}
                />
                <Tooltip formatter={amount} contentStyle={style} />
                <Bar
                  name="Pemasukan"
                  dataKey="income"
                  fill={green}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
                <Bar
                  name="Pengeluaran"
                  dataKey="expense"
                  fill={red}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={16}
                  isAnimationActive={false}
                />
              </BarChart>
            ) : (
              <AreaChart data={points} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="flowIncomeFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={green} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={green} stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="flowExpenseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={red} stopOpacity={0.14} />
                    <stop offset="100%" stopColor={red} stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={tick}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                  minTickGap={24}
                  interval="preserveStartEnd"
                />
                <YAxis
                  domain={[0, 'auto']}
                  tickFormatter={short}
                  axisLine={false}
                  tickLine={false}
                  tick={tick}
                  width={60}
                  tickMargin={8}
                  tickCount={4}
                />
                <Tooltip
                  formatter={amount}
                  contentStyle={style}
                  cursor={{ stroke: 'var(--border-strong)', strokeDasharray: '3 3' }}
                />
                {['income', 'expense'].map((x, i) => (
                  <Area
                    key={x}
                    name={i ? 'Pengeluaran' : 'Pemasukan'}
                    dataKey={x}
                    type="monotone"
                    stroke={i ? red : green}
                    strokeWidth={2}
                    fill={i ? 'url(#flowExpenseFill)' : 'url(#flowIncomeFill)'}
                    dot={points.length === 1}
                    activeDot={{ r: 4, strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                ))}
              </AreaChart>
            )}
          </Chart>
        </>
      )}
    </Panel>
  )
}

export function breakdown(rows: Tx[], categories: Item<'category'>[]) {
  const groups = new Map<string, Tx[]>()
  for (const r of rows)
    if (r.type === 'Pengeluaran') {
      const list = groups.get(r.category) ?? []
      list.push(r)
      groups.set(r.category, list)
    }
  return Array.from(groups, ([id, entries]) => {
    const c = categories.find((x) => x.id === id)
    return {
      name: c?.name ?? 'Lainnya',
      fill: c?.color || 'var(--fallback-chart)',
      amount: sum(entries),
    }
  }).sort((a, b) => b.amount - a.amount)
}

export function Donut({ items }: { items: ReturnType<typeof breakdown> }) {
  const [detail, toggle] = useState(false)
  const total = sum(items)
  return (
    <Panel
      title="Pengeluaran per kategori"
      action={
        total > 0 ? (
          <IconButton
            aria-pressed={detail}
            label="Ganti persentase atau nominal"
            onClick={() => toggle(!detail)}
          >
            <Ellipsis size={16} />
          </IconButton>
        ) : undefined
      }
    >
      {!total ? (
        <Empty
          action={
            <button className="text-action" onClick={() => open({ kind: 'tx' })}>
              Catat pengeluaran
            </button>
          }
        >
          Belum ada pengeluaran periode ini.
        </Empty>
      ) : (
        <div className="donut-layout">
          <div className="donut">
            <Chart label={'Total pengeluaran ' + rp(total)} height={168}>
              <PieChart>
                <Pie
                  data={items}
                  dataKey="amount"
                  nameKey="name"
                  innerRadius="68%"
                  outerRadius="94%"
                  paddingAngle={2}
                  cornerRadius={2}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={false}
                />
                <Tooltip contentStyle={style} formatter={amount} />
              </PieChart>
            </Chart>
            <div className="donut-center" title={rp(total)}>
              <small>Total</small>
              <b className="numeric">{rpCompact(total)}</b>
            </div>
          </div>
          <div className="category-legend">
            {items.map((x, i) => {
              const pct = Math.round((100 * x.amount) / total)
              return (
                <div className="category-item" key={i} title={rp(x.amount)}>
                  <div className="between">
                    <span className="category-name">
                      <i style={{ background: x.fill }} />
                      <span>{x.name}</span>
                    </span>
                    <span className="category-vals numeric">
                      <small>{detail ? rp(x.amount) : rpCompact(x.amount)}</small>
                      <b>{pct}%</b>
                    </span>
                  </div>
                  <div className="category-bar" aria-hidden="true">
                    <div
                      className="category-bar-fill"
                      style={{ width: `${Math.max(4, pct)}%`, background: x.fill }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </Panel>
  )
}

export function Trend({ rows, to }: { rows: Tx[]; to: string }) {
  const values = Array.from({ length: 12 }, (_, i) => {
    const date = addMonths(startOfMonth(to), i - 11)
    return {
      name: fmt(date, 'MMM'),
      ...totals(rows.filter((r) => r.start.startsWith(day(date).slice(0, 7)))),
    }
  })
  return (
    <Panel title="Tren 12 bulan">
      <Legend />
      <Chart label="Tren arus kas 12 bulan">
        <BarChart data={values} barGap={4}>
          <CartesianGrid vertical={false} stroke="var(--border-subtle)" strokeDasharray="3 3" />
          <YAxis width={64} tick={tick} axisLine={false} tickLine={false} tickFormatter={short} />
          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={tick} />
          <Tooltip formatter={amount} contentStyle={style} />
          <Bar
            name="Pemasukan"
            dataKey="income"
            fill={green}
            radius={[4, 4, 0, 0]}
            maxBarSize={16}
            isAnimationActive={false}
          />
          <Bar
            name="Pengeluaran"
            dataKey="expense"
            fill={red}
            radius={[4, 4, 0, 0]}
            maxBarSize={16}
            isAnimationActive={false}
          />
        </BarChart>
      </Chart>
    </Panel>
  )
}

export { Heatmap } from './Heatmap'
