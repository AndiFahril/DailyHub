import { useState } from 'react'
import { cents } from '@dailyhub/shared/domain/finance'
import { within } from '@dailyhub/shared/domain/period'
import { startOfWeek, subDays } from '@dailyhub/shared/domain/civil'
import { day, fmt, rp } from '@dailyhub/shared/i18n'
import { type Tx } from '@dailyhub/shared/domain/schema'
import { Panel } from '../../components/ui/kit'
export function Heatmap({ rows, to }: { rows: Tx[]; to: string }) {
  const from = day(subDays(startOfWeek(to, { weekStartsOn: 1 }), 7 * 19)),
    points = within(rows, from, to).filter((x) => x.type === 'Pengeluaran')
  const values = new Map<string, number>()
  for (const r of points) {
    const d = r.start.slice(0, 10)
    values.set(d, (cents(values.get(d) ?? 0) + cents(r.amount)) / 100)
  }
  const max = Math.max(1, ...values.values())
  const [active, set] = useState('')
  return (
    <Panel title="Aktivitas Pengeluaran">
      <p>20 minggu terakhir hingga {fmt(to)}</p>
      <div className="heat">
        {Array.from({ length: 140 }, (_, i) => {
          const d = day(subDays(from, -i)),
            n = values.get(d) ?? 0,
            label = fmt(d) + ' · ' + rp(n)
          return d <= to ? (
            <button
              aria-label={label}
              title={label}
              onFocus={() => set(label)}
              onClick={() => set(label)}
              onMouseEnter={() => set(label)}
              key={d}
              style={{
                background: n
                  ? 'color-mix(in srgb, var(--chart-green) ' + (25 + (n / max) * 75) + '%, var(--soft))'
                  : 'var(--tint)',
              }}
            />
          ) : (
            <span key={d} />
          )
        })}
      </div>
      <small>{active || 'Pilih kotak untuk melihat nominal harian.'}</small>
    </Panel>
  )
}
