import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronDown,
  X,
  CalendarDays,
  ArrowRightLeft,
  Folder,
  Wallet,
  Tag,
  Search,
  Check,
} from 'lucide-react'
import { useLedger, edit } from '../../data/store'
import { fmt, rp } from '@dailyhub/shared/i18n'
export type Choice = {
  id: string
  name: string
  group?: string
  detail?: string
  when?: string
  money?: number
}
type Props = {
  label: string
  name?: string
  items: Choice[]
  value?: string
  initial?: string
  onPick?: (id: string) => void
  free?: boolean
  multi?: boolean
  empty?: string
  clear?: boolean
  compact?: boolean
  onOpen?: (id: string) => void
}
function icon(label: string) {
  return label === 'Kegiatan'
    ? CalendarDays
    : label === 'Transaksi'
      ? ArrowRightLeft
      : label.includes('ompet')
        ? Wallet
        : label === 'Folder'
          ? Folder
          : Tag
}
export function Combo({
  label,
  name,
  items,
  value,
  initial = '',
  onPick,
  free,
  multi,
  empty = 'Pilih…',
  clear = true,
  compact,
  onOpen,
}: Props) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    list = useRef<HTMLDivElement>(null)
  const [stored, save] = useState(initial),
    selected = value ?? stored
  const [query, search] = useState(''),
    [open, show] = useState(false),
    [index, focus] = useState(0),
    [style, place] = useState<CSSProperties>({})
  const chosen = items.find((x) => x.id === selected),
    Icon = icon(chosen?.group ?? label)
  const text = free ? selected : query
  const term = (multi ? (text.split(',').at(-1) ?? '') : text).trim().toLocaleLowerCase('id')
  const results = useMemo(
    () =>
      open
        ? items.filter((x) => (x.name + ' ' + (x.when ?? x.detail ?? '')).toLowerCase().includes(term))
        : [],
    [items, open, term],
  )
  const active = Math.min(index, results.length - 1)
  const [limit, extend] = useState(50)
  const update = (next: string) => {
    save(next)
    onPick?.(next)
    const form = root.current?.closest('form')
    if (form)
      root.current
        ?.querySelector('input[type=hidden]')
        ?.dispatchEvent(new Event('input', { bubbles: true }))
  }
  function openMenu() {
    const selectedIdx = items.findIndex((x) => x.id === selected)
    focus(selectedIdx >= 0 ? selectedIdx : 0)
    show(true)
  }
  function close() {
    show(false)
    search('')
    focus(0)
    extend(50)
  }
  function choose(x: Choice) {
    if (multi) {
      const values = selected
        .split(',')
        .slice(0, -1)
        .map((v) => v.trim())
        .filter(Boolean)
      update([...new Set([...values, x.name])].join(', ') + ', ')
    } else update(x.id)
    close()
    input.current?.focus()
  }
  useLayoutEffect(() => {
    if (!open) return
    const adjust = () => {
      const el = root.current?.querySelector('.combo-box')
      if (!el) return
      const box = el.getBoundingClientRect()
      const vv = window.visualViewport
      const vvTop = vv?.offsetTop ?? 0
      const vvLeft = vv?.offsetLeft ?? 0
      const vvWidth = vv?.width ?? window.innerWidth
      const vvHeight = vv?.height ?? window.innerHeight
      const gap = 4
      const below = vvTop + vvHeight - box.bottom - 12
      const above = box.top - vvTop - 12
      const flip = below < 180 && above > below
      const baseWidth = compact ? Math.max(box.width, 180) : box.width || 180
      const width = Math.min(vvWidth - 12, baseWidth)
      const clampedLeft = Math.max(vvLeft + 6, Math.min(box.left, vvLeft + vvWidth - width - 6))
      const dialog = root.current?.closest('dialog')
      const maxHeight = Math.min(266, Math.max(72, flip ? above : below))
      if (dialog) {
        const host = dialog.getBoundingClientRect()
        const originLeft = host.left + dialog.clientLeft
        const originTop = host.top + dialog.clientTop
        place({
          position: 'absolute',
          left: clampedLeft - originLeft,
          width,
          maxHeight,
          top: flip ? box.top - originTop - gap : box.bottom - originTop + gap,
          bottom: undefined,
          translate: flip ? '0 -100%' : undefined,
        })
      } else {
        place({
          position: 'fixed',
          left: clampedLeft,
          width,
          maxHeight,
          top: flip ? box.top - gap : box.bottom + gap,
          bottom: undefined,
          translate: flip ? '0 -100%' : undefined,
        })
      }
    }
    adjust()
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(adjust) : null
    observer?.observe(root.current!)
    const scroll = (e: Event) => {
      if (e.target !== list.current) adjust()
    }
    window.addEventListener('scroll', scroll, true)
    window.addEventListener('resize', adjust)
    window.visualViewport?.addEventListener('resize', adjust)
    window.visualViewport?.addEventListener('scroll', adjust)
    const later = setTimeout(adjust, 225)
    return () => {
      clearTimeout(later)
      observer?.disconnect()
      window.removeEventListener('scroll', scroll, true)
      window.removeEventListener('resize', adjust)
      window.visualViewport?.removeEventListener('resize', adjust)
      window.visualViewport?.removeEventListener('scroll', adjust)
    }
  }, [open, compact])
  useLayoutEffect(() => {
    if (open && active >= 0)
      document.getElementById(id + '-' + active)?.scrollIntoView?.({ block: 'nearest' })
  }, [active, id, open])
  return (
    <div
      className={'combo field ' + (compact ? 'compact-combo' : '')}
      ref={root}
      onBlur={(e) => {
        const nextTarget = e.relatedTarget as Node | null
        if (!root.current?.contains(nextTarget) && !list.current?.contains(nextTarget)) close()
      }}
    >
      <label className={compact ? 'sr-only' : ''} htmlFor={id}>
        {label}
      </label>
      <input type="hidden" name={name} value={selected} />
      <div className="combo-box">
        {open && !free ? <Search /> : <Icon />}
        {chosen && !free && !open && (
          <span className="choice-chip" title={chosen.name}>
            {chosen.name}
          </span>
        )}
        <input
          id={id}
          ref={input}
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={open ? id + '-list' : undefined}
          aria-activedescendant={open && active >= 0 ? id + '-' + active : undefined}
          aria-description={chosen && !free ? chosen.name : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          className={chosen && !free && !open ? 'covered' : ''}
          value={text}
          placeholder={open ? 'Cari…' : empty}
          onClick={() => openMenu()}
          onChange={(e) => {
            show(true)
            focus(0)
            extend(50)
            if (free) update(e.target.value)
            else search(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) {
              e.preventDefault()
              e.stopPropagation()
              close()
              return
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              e.stopPropagation()
              show(true)
              focus(
                open
                  ? Math.min(results.length - 1, Math.max(0, active + (e.key === 'ArrowDown' ? 1 : -1)))
                  : 0,
              )
              return
            }
            if (!open) return
            if ((e.key === 'Home' || e.key === 'End') && !free) {
              e.preventDefault()
              focus(e.key === 'Home' ? 0 : results.length - 1)
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              if (results[active]) choose(results[active])
              else close()
            }
          }}
        />
        {clear && selected && !open && (
          <button
            type="button"
            aria-label={'Hapus pilihan ' + label}
            onClick={() => {
              update('')
              close()
              input.current?.focus()
            }}
          >
            <X />
          </button>
        )}
        <button
          type="button"
          aria-label={'Pilihan ' + label}
          onClick={() => {
            if (open) close()
            else {
              openMenu()
              input.current?.focus()
            }
          }}
        >
          <ChevronDown />
        </button>
      </div>
      {open &&
        createPortal(
          <div
            className="combo-pop"
            ref={list}
            style={style}
            role="listbox"
            id={id + '-list'}
            aria-label={label}
            onScroll={(e) => {
              const el = e.currentTarget
              if (limit < results.length && el.scrollHeight - el.scrollTop - el.clientHeight < 50)
                extend((n) => n + 60)
            }}
            onMouseDown={(e) => e.preventDefault()}
          >
            {results.slice(0, Math.max(limit, active + 1)).map((x, i) => {
              const I = icon(x.group ?? label)
              return (
                <div key={x.id}>
                  {x.group && x.group !== results[i - 1]?.group && (
                    <small className="combo-group">{x.group}</small>
                  )}
                  <div
                    id={id + '-' + i}
                    role="option"
                    aria-selected={selected === x.id}
                    data-active={i === active}
                    className="combo-option"
                    aria-label={x.name}
                    title={x.name}
                    onMouseEnter={() => focus(i)}
                    onMouseMove={() => {
                      if (index !== i) focus(i)
                    }}
                    onClick={() => choose(x)}
                  >
                    <I />
                    <span>{x.name}</span>
                    {selected === x.id && <Check className="combo-check" size={14} aria-hidden="true" />}
                    {x.detail && <small>{x.detail}</small>}
                    {x.when && (
                      <small>
                        {fmt(x.when, 'd MMM yy')}
                        {x.money !== undefined ? ' · ' + rp(x.money) : ''}
                      </small>
                    )}
                  </div>
                </div>
              )
            })}
            {!results.length && (
              <small className="combo-group">{free ? 'Ketik nilai baru.' : 'Tidak ada hasil.'}</small>
            )}
          </div>,
          root.current?.closest('dialog') ?? document.body,
        )}
      {chosen && onOpen && (
        <button className="text-action short" type="button" onClick={() => onOpen(selected)}>
          Buka {chosen.name}
        </button>
      )}
    </div>
  )
}
export function Related({ initial, exclude }: { initial?: string; exclude?: string }) {
  const { data } = useLedger()
  const items = useMemo(
    () =>
      [...data.event, ...data.tx]
        .filter((x) => x.id !== exclude)
        .sort((a, b) => a.kind.localeCompare(b.kind) || b.start.localeCompare(a.start))
        .map((x) => ({
          id: x.id,
          name: x.name,
          group: x.kind === 'event' ? 'Kegiatan' : 'Transaksi',
          when: x.start,
          money: x.kind === 'tx' ? x.amount : undefined,
        })),
    [data, exclude],
  )
  return (
    <Combo
      label="Kegiatan atau transaksi terkait"
      name="related"
      items={items}
      initial={initial}
      empty="Cari kegiatan atau transaksi"
      onOpen={(id) => {
        const row = [...data.tx, ...data.event].find((x) => x.id === id)
        if (
          row &&
          (!document.querySelector('dialog[data-dirty]') ||
            confirm('Abaikan perubahan dan buka tautan?'))
        )
          edit(row)
      }}
    />
  )
}
export function Suggest({
  label,
  name,
  initial,
  value,
  onPick,
  tags = false,
}: {
  label: string
  name?: string
  initial?: string
  value?: string
  onPick?: (v: string) => void
  tags?: boolean
}) {
  const { data, prefs } = useLedger()
  const items = useMemo(() => {
    const all = [...data.note, ...data.task].filter((x) => !x.deleted)
    const choices = tags ? [...all, ...data.tx].flatMap((x) => x.tags) : all.map((x) => x.folder)
    const order = tags ? [] : (prefs.folderOrder ?? []).filter((x) => choices.includes(x))
    return [...new Set([...order, ...choices])].filter(Boolean).map((name) => ({ id: name, name }))
  }, [data, prefs, tags])
  return (
    <Combo
      {...{ label, name, initial, value, onPick, items }}
      free
      multi={tags}
      empty={tags ? 'Pisahkan dengan koma' : 'Pilih atau ketik folder'}
    />
  )
}
