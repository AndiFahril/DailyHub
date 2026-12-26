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
import { Panel, Empty, Select, IconButton } from '../../components/ui/kit'
import { open } from '../../data/store'
import { Ellipsis } from 'lucide-react'
export const green = 'var(--chart-green)',
  red = 'var(--chart-red)'
const style = {
  background: 'var(--card)',
  color: 'var(--ink)',
  borderRadius: 4,
  border: '1px solid var(--line)',
  fontSize: 13,
}
const tick = { fontFamily: 'var(--mono)', fill: 'var(--muted)', fontSize: 12 }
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
            <Select
              label=""
              aria-label="Interval arus kas"
              value={unit}
              options={['Harian', 'Mingguan', 'Bulanan']}
              onChange={(e) => set(e.target.value)}
            />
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
          <Chart label="Arus kas pemasukan dan pengeluaran" height={200}>
            {points.length < 7 ? (
              <BarChart data={points} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={tick} axisLine={false} tickLine={false} tickMargin={8} />
                <YAxis
                  domain={[0, 'auto']}
                  tickFormatter={short}
                  axisLine={false}
                  tickLine={false}
                  tick={tick}
                  width={68}
                  tickMargin={8}
                  tickCount={4}
                />
                <Tooltip formatter={amount} contentStyle={style} />
                <Bar
                  name="Pemasukan"
                  dataKey="income"
                  fill={green}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  name="Pengeluaran"
                  dataKey="expense"
                  fill={red}
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            ) : (
              <AreaChart data={points} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  {[green, red].map((c, i) => (
                    <linearGradient id={'flow' + i} key={c} x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor={c} stopOpacity={0.21} />
                      <stop offset="100%" stopColor={c} stopOpacity={0.01} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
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
                  width={68}
                  tickMargin={8}
                  tickCount={4}
                />
                <Tooltip
                  formatter={amount}
                  contentStyle={style}
                  cursor={{ stroke: 'var(--muted)', strokeDasharray: '3 3' }}
                />
                {['income', 'expense'].map((x, i) => (
                  <Area
                    key={x}
                    name={i ? 'Pengeluaran' : 'Pemasukan'}
                    dataKey={x}
                    type="monotone"
                    stroke={i ? red : green}
                    strokeWidth={2.5}
                    fill={'url(#flow' + i + ')'}
                    dot={points.length === 1}
                    activeDot={{ r: 5, strokeWidth: 2 }}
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
      fill: c?.color ? 'color-mix(in srgb,' + c.color + ' 82%,var(--ink))' : 'var(--fallback-chart)',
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
            <Ellipsis />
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
            <Chart label={'Total pengeluaran ' + rp(total)} height={208}>
              <PieChart>
                <Pie
                  data={items}
                  dataKey="amount"
                  nameKey="name"
                  innerRadius="77%"
                  outerRadius="98%"
                  paddingAngle={2}
                  cornerRadius={1}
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
              <b>{rpCompact(total)}</b>
            </div>
          </div>
          <div className="category-legend">
            {items.map((x, i) => (
              <div className="between" key={i} title={rp(x.amount)}>
                <span>
                  <i style={{ background: x.fill }} />
                  {x.name}
                </span>
                <b>{detail ? rp(x.amount) : Math.round((100 * x.amount) / total) + '%'}</b>
              </div>
            ))}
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
        <BarChart data={values}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <YAxis width={74} tick={tick} axisLine={false} tickLine={false} tickFormatter={short} />
          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={tick} />
          <Tooltip formatter={amount} contentStyle={style} />
          <Bar
            name="Pemasukan"
            dataKey="income"
            fill={green}
            radius={[5, 5, 0, 0]}
            isAnimationActive={false}
          />
          <Bar
            name="Pengeluaran"
            dataKey="expense"
            fill={red}
            radius={[5, 5, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </Chart>
    </Panel>
  )
}
export { Heatmap } from './Heatmap'
