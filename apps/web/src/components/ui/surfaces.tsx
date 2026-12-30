import type { ReactNode } from 'react'
export function Table({ columns, children }: { columns: string[]; children: ReactNode }) {
  return (
    <div className="overflow-auto">
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
export function Panel({
  title,
  action,
  children,
  className = '',
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={'panel ' + className}>
      <div className="between panel-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
export function PageTitle({
  title,
  detail,
  children,
}: {
  title: string
  detail?: string
  children: ReactNode
}) {
  return (
    <div className="between page-title">
      <div>
        <h1>{title}</h1>
        {detail && <p>{detail}</p>}
      </div>
      <div className="row wrap">{children}</div>
    </div>
  )
}
export function Loading() {
  return (
    <div className="skeleton" role="status" aria-label="Memuat halaman">
      <div className="skeleton-row">
        <div className="skeleton-block">
          <span className="skeleton-line short" />
          <span className="skeleton-line tall" />
          <span className="skeleton-line mid" />
        </div>
        <div className="skeleton-block">
          <span className="skeleton-line short" />
          <span className="skeleton-line tall" />
        </div>
        <div className="skeleton-block">
          <span className="skeleton-line short" />
          <span className="skeleton-line tall" />
        </div>
      </div>
      <div className="skeleton-block">
        <span className="skeleton-line short" />
        <span className="skeleton-line mid" />
      </div>
    </div>
  )
}
export function Progress({
  value,
  label,
  goal = false,
}: {
  value: number
  label: string
  goal?: boolean
}) {
  return (
    <progress
      max="100"
      value={Math.min(100, Math.max(0, value))}
      aria-label={label}
      className={goal ? 'goal-bar' : value >= 100 ? 'full' : value >= 80 ? 'warn' : ''}
    />
  )
}
