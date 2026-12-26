import { useState, useId, useRef, type ReactNode } from 'react'
import { ChevronsUpDown, type LucideIcon } from 'lucide-react'
type Field = [string, LucideIcon, ReactNode, boolean?]
export function Extras({ fields }: { fields: (Field | false | undefined)[] }) {
  const id = useId(),
    [shown, toggle] = useState<string[]>([]),
    [used, mark] = useState<Record<string, boolean>>({})
  const items = fields.filter((x): x is Field => !!x)
  const all = items.every(([k]) => shown.includes(k))
  return (
    <div className="span extras">
      <div className="extras-bar">
        {items.map(([k, Icon, , filled], i) => (
          <button
            type="button"
            key={k}
            title={k}
            aria-label={k}
            data-hint={k}
            data-used={
              (k === 'Lampiran struk' || k === 'Subtugas' || k === 'Daftar periksa'
                ? filled
                : (used[k] ?? filled)) || undefined
            }
            aria-expanded={shown.includes(k)}
            aria-controls={id + i}
            onClick={() => toggle(shown.includes(k) ? shown.filter((x) => x !== k) : [...shown, k])}
          >
            <Icon />
          </button>
        ))}
        <button
          type="button"
          className="expand-all"
          aria-expanded={all}
          onClick={() => toggle(all ? [] : items.map(([k]) => k))}
        >
          <ChevronsUpDown />
          {all ? 'Ringkas' : 'Detail lainnya'}
        </button>
      </div>
      {items.map(([k, , node], i) => {
        const visible = shown.includes(k)
        return (
          <div
            key={k}
            id={id + i}
            inert={!visible}
            className={'disclosure ' + (visible ? 'expanded' : '')}
            onInputCapture={(e) => {
              const el = e.currentTarget
              queueMicrotask(() =>
                mark((prev) => ({
                  ...prev,
                  [k]: Array.from(el.querySelectorAll<HTMLInputElement>('input,textarea,select')).some(
                    (x) => (x.type === 'checkbox' ? x.checked : !!x.value && x.value !== 'Tidak'),
                  ),
                })),
              )
            }}
          >
            <div>
              <div className="form-grid">{node}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
export function AutoArea({ label, name, initial }: { label: string; name: string; initial?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  function fit() {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(164, el.scrollHeight + 2) + 'px'
  }
  return (
    <label className="field span">
      {label}
      <textarea
        className="auto-area"
        rows={2}
        ref={ref}
        name={name}
        defaultValue={initial}
        onInput={fit}
        onFocus={fit}
      />
    </label>
  )
}
