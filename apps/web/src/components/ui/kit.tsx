import { SortArea, SortList, shift } from './Sortable'
import { useState, useLayoutEffect, useEffect, useRef, type ReactNode, type ComponentProps } from 'react'
import { X, ChevronDown, Trash2, Undo2, Redo2 } from 'lucide-react'
import { useUI, open, historyStep, erase, useLedger } from '../../data/store'
import { fmt, t } from '@dailyhub/shared/i18n'
import type { Row } from '@dailyhub/shared/domain/schema'
export function Button({ className = '', type = 'button', ...p }: ComponentProps<'button'>) {
  return <button type={type} className={'btn ' + className} {...p} />
}
export function IconButton({ label, ...p }: ComponentProps<'button'> & { label: string }) {
  return <Button title={label} aria-label={label} className="icon" {...p} />
}
type Props = ComponentProps<'input'> & { label: string }
export function Input({ label, ...p }: Props) {
  if (p.type === 'date' || p.type === 'time' || p.type === 'month')
    return <LocalPicker label={label} {...p} />
  return (
    <label className="field">
      {label}
      <input {...p} />
    </label>
  )
}
function LocalPicker({ label, onChange, ...p }: Props) {
  const [local, set] = useState(String(p.defaultValue ?? ''))
  const value = String(p.value ?? local)
  const time = p.type === 'time'
  const text = value
    ? time
      ? value
      : p.type === 'date'
        ? fmt(value)
        : fmt(value + '-01', 'MMMM yyyy')
    : time
      ? 'Pilih jam'
      : 'Pilih tanggal'
  return (
    <label className="field">
      {label}
      <span className="local-picker">
        <input
          {...p}
          lang="id-ID"
          onChange={(e) => {
            set(e.currentTarget.value)
            onChange?.(e)
          }}
          onClick={(e) => {
            const input = e.currentTarget
            if (!e.detail || input.disabled || input.readOnly) return
            try {
              input.showPicker?.()
            } catch {
              input.focus()
            }
          }}
        />
        <span aria-hidden="true">{text}</span>
      </span>
    </label>
  )
}
export function DatePicker(p: Props) {
  return <Input type="date" {...p} />
}
export function TimePicker(p: Props) {
  return <Input type="time" {...p} />
}
export function TextArea({ label, ...p }: ComponentProps<'textarea'> & { label: string }) {
  return (
    <label className="field">
      {label}
      <textarea {...p} />
    </label>
  )
}
export function Select({
  label,
  options,
  children,
  ...p
}: ComponentProps<'select'> & { label: string; options?: readonly string[] }) {
  return (
    <label className="field">
      {label}
      <span className="select">
        <select {...p}>
          {options?.map((x) => (
            <option key={x}>{x}</option>
          ))}
          {children}
        </select>
        <ChevronDown size={15} />
      </span>
    </label>
  )
}
export function Check({ label, ...p }: Props) {
  return (
    <label className="row check">
      <input type="checkbox" {...p} />
      {label}
    </label>
  )
}
export function Tabs<T extends string>({
  value,
  items,
  render,
  onChange,
}: {
  value: T
  items: readonly T[]
  render?: (v: T) => ReactNode
  onChange: (x: T) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const bar = ref.current!,
      button = bar.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
    if (!button) return
    const measure = () => {
      bar.style.setProperty('--left', button.offsetLeft + 'px')
      bar.style.setProperty('--width', button.offsetWidth + 'px')
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const obs = new ResizeObserver(measure)
    Array.from(bar.children).forEach((c) => obs.observe(c))
    return () => obs.disconnect()
  }, [value, items])
  return (
    <div
      className="tabs"
      ref={ref}
      onKeyDown={(e) => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return
        e.preventDefault()
        e.stopPropagation()
        const idx =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? items.length - 1
              : (items.indexOf(value) + (e.key === 'ArrowLeft' ? -1 : 1) + items.length) % items.length
        onChange(items[idx])
        ref.current?.querySelectorAll('button')[idx].focus()
      }}
    >
      {items.map((x) => (
        <button key={x} type="button" aria-pressed={x === value} onClick={() => onChange(x)}>
          {render ? render(x) : x}
        </button>
      ))}
    </div>
  )
}
export function Toast() {
  const notice = useUI((s) => s.notice)
  const reversible = useUI((s) => s.reversible)
  const message = useUI((s) => s.message)
  return (
    <div key={notice} role="status" className={message ? 'toast' : 'sr-only'}>
      {message}
      {message && reversible && (
        <button className="undo" onClick={() => historyStep()}>
          Urungkan
        </button>
      )}
    </div>
  )
}
export function Modal({
  title,
  children,
  wide = false,
  drawer = false,
  onClose = () => open(),
}: {
  title: string
  children: ReactNode
  wide?: boolean
  drawer?: boolean
  onClose?: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  function dismiss() {
    const el = ref.current
    if (!el || el.hasAttribute('data-closing') || el.querySelector('[aria-busy=true]')) return
    if (el.hasAttribute('data-dirty') && !confirm('Tutup dan abaikan perubahan yang belum disimpan?'))
      return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onClose()
      return
    }
    el.dataset.closing = ''
    window.setTimeout(() => {
      if (el.isConnected) {
        delete el.dataset.closing
        onClose()
      }
    }, 150)
  }
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.querySelector<HTMLElement>(
      'input[autofocus],input#cash,input[name=name],.commands .command',
    )?.focus()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={(wide ? 'wide ' : '') + (drawer ? 'drawer' : '')}
      onCancel={(e) => {
        e.preventDefault()
        dismiss()
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
    >
      <div className="modal-body">
        <header className="between">
          <h2>{title}</h2>
          <IconButton label="Tutup" onClick={dismiss}>
            <X />
          </IconButton>
        </header>
        {children}
        <Toast />
      </div>
    </dialog>
  )
}
export function Drawer(p: ComponentProps<typeof Modal>) {
  return <Modal {...p} drawer />
}
export function FormEnd({
  row,
  children,
  error,
  del,
  busy,
  invalid,
}: {
  row?: Row
  children?: ReactNode
  error?: string
  del?: () => void
  busy?: boolean
  invalid?: string
}) {
  const { data } = useLedger()
  const end = useRef<HTMLDivElement>(null)
  const [valid, setValid] = useState(false)
  useLayoutEffect(() => {
    const form = end.current?.closest('form')
    if (!form) return
    const el = form.closest('dialog')
    function check() {
      if (!form) return
      const amount = form.querySelector<HTMLInputElement>('input[name="amount"]')
      const title = form.querySelector<HTMLInputElement>('input[name="name"][required]')
      setValid(
        !form.querySelector(':invalid,[aria-invalid=true]') &&
          (!amount || Number(amount.value) > 0) &&
          (!title || !!title.value.trim()),
      )
    }
    const dirty = () => {
      if (el) el.dataset.dirty = ''
      queueMicrotask(check)
    }
    const clicks = (e: Event) => {
      if (
        (e.target as HTMLElement).closest(
          'button[aria-pressed],button[aria-label^="Hapus"],.combo-option,.undo',
        )
      )
        dirty()
    }
    const unload = (e: BeforeUnloadEvent) => {
      if (el?.hasAttribute('data-dirty')) e.preventDefault()
    }
    form.addEventListener('input', dirty)
    form.addEventListener('change', dirty)
    form.addEventListener('click', clicks)
    window.addEventListener('beforeunload', unload)
    const observer = new MutationObserver(check)
    observer.observe(form, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['aria-invalid', 'value', 'required'],
    })
    check()
    return () => {
      observer.disconnect()
      form.removeEventListener('input', dirty)
      form.removeEventListener('change', dirty)
      form.removeEventListener('click', clicks)
      window.removeEventListener('beforeunload', unload)
    }
  }, [])
  return (
    <div ref={end} className="span" aria-busy={busy}>
      <div role="alert" className="error">
        {invalid || error}
      </div>
      <footer className="row">
        {row && (
          <IconButton
            label={t.remove}
            className="danger icon"
            onClick={() => (del ? del() : erase(row, data))}
          >
            <Trash2 />
          </IconButton>
        )}
        <div className="grow" />
        {children}
        <Button
          onClick={(e) =>
            e.currentTarget.closest('dialog')?.dispatchEvent(new Event('cancel', { cancelable: true }))
          }
        >
          {t.cancel}
        </Button>
        <Button
          type="submit"
          disabled={busy || !!invalid || !valid}
          className="primary"
          onMouseDown={(e) => {
            // Keep the open suggestion list from shifting the footer between pointer down and click.
            if (document.activeElement?.matches('[role=combobox][aria-expanded=true]'))
              e.preventDefault()
          }}
        >
          {busy ? 'Menyimpan…' : t.save}
        </Button>
      </footer>
    </div>
  )
}
export function History() {
  const { undo, redo } = useUI()
  return (
    <div className="row">
      <IconButton disabled={!undo} label="Urungkan" onClick={() => historyStep()}>
        <Undo2 />
      </IconButton>
      <IconButton disabled={!redo} label="Ulangi" onClick={() => historyStep(false)}>
        <Redo2 />
      </IconButton>
    </div>
  )
}
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <span>{children}</span>
      {action}
    </div>
  )
}
export { Table, Panel, PageTitle, Loading, Progress } from './surfaces'
export function Checklist({
  items,
  change,
}: {
  items: { text: string; done: boolean; position?: number }[]
  change: (xs: typeof items) => void
}) {
  const [prev, backup] = useState<typeof items>()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!prev) return
    const timer = setTimeout(() => backup(undefined), 4500)
    return () => clearTimeout(timer)
  }, [prev])
  const rows = items.map((x, i) => ({ id: 'check-' + i, name: x.text, index: i }))
  return (
    <div className="stack" ref={box}>
      <SortArea
        onMove={(target) => {
          const dialog = box.current?.closest('dialog')
          if (dialog) dialog.dataset.dirty = ''
          backup(items)
          change(shift(rows, target).map(({ index }, position) => ({ ...items[index], position })))
        }}
      >
        <SortList items={rows}>
          {({ index: i }) => (
            <div className="row">
              <Check
                label={items[i].text}
                checked={items[i].done}
                onChange={() => {
                  backup(undefined)
                  change(items.map((a, j) => (j === i ? { ...a, done: !a.done } : a)))
                }}
              />
              <IconButton
                label={'Hapus ' + items[i].text}
                onClick={() => {
                  backup(undefined)
                  change(items.filter((_, j) => i !== j))
                }}
              >
                <X />
              </IconButton>
            </div>
          )}
        </SortList>
      </SortArea>
      {prev && (
        <div className="toast" role="status">
          Dipindahkan
          <button
            type="button"
            className="undo"
            onClick={() => {
              change(prev)
              backup(undefined)
            }}
          >
            Urungkan
          </button>
        </div>
      )}
      <input
        aria-label="Tambah butir"
        placeholder="Tambah butir, lalu Enter"
        onBlur={(e) => {
          if (e.target.value.trim()) {
            backup(undefined)
            change([...items, { text: e.target.value.trim(), done: false, position: items.length }])
            e.target.value = ''
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            e.currentTarget.blur()
            e.currentTarget.focus()
          }
        }}
      />
    </div>
  )
}
