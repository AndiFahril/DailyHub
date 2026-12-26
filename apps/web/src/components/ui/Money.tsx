import { useEffect, useId, useRef, useState } from 'react'

export const MAX_MONEY = 90_000_000_000_000

export type MoneyFormatOptions = {
  allowDecimal?: boolean
  allowNegative?: boolean
}

export function formatMoneyInput(
  raw: string | number,
  { allowDecimal = false, allowNegative = false }: MoneyFormatOptions = {},
): string {
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return ''
    const sign = allowNegative && raw < 0 ? '-' : ''
    const abs = Math.abs(raw)
    const [intPart, decPart] = String(abs).split('.')
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    return sign + grouped + (allowDecimal && decPart ? ',' + decPart.slice(0, 2) : '')
  }

  let s = raw.trim().replace(/rp/gi, '').replace(/\s+/g, '')
  if (!s) return ''

  const neg = allowNegative && s.startsWith('-')
  if (s.startsWith('-')) s = s.slice(1)

  if (allowDecimal) {
    s = s.replace(/[^\d.,]/g, '')
    const commaIdx = s.indexOf(',')
    let intRaw = commaIdx >= 0 ? s.slice(0, commaIdx) : s
    const decRaw =
      commaIdx >= 0
        ? s
            .slice(commaIdx + 1)
            .replace(/[^\d]/g, '')
            .slice(0, 2)
        : undefined
    intRaw = intRaw.replace(/\./g, '')
    if (!intRaw && decRaw === undefined) return neg ? '-' : ''
    const cleanedInt = (intRaw || '0').replace(/^0+(?=\d)/, '')
    const grouped = cleanedInt.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    return (neg ? '-' : '') + grouped + (decRaw !== undefined ? ',' + decRaw : '')
  }

  const digits = s.replace(/\D/g, '')
  if (!digits) return neg ? '-' : ''
  const cleaned = digits.replace(/^0+(?=\d)/, '')
  return (neg ? '-' : '') + cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function parseMoneyInput(
  text: string,
  { allowDecimal = false, allowNegative = false }: MoneyFormatOptions = {},
): number | undefined {
  const trimmed = text.trim()
  if (!trimmed || trimmed === '-') return undefined
  const neg = allowNegative && trimmed.startsWith('-')
  const unsigned = neg ? trimmed.slice(1) : trimmed
  if (!unsigned) return undefined
  const pattern = allowDecimal
    ? /^(?:\d{1,3}(?:\.\d{3})*|\d+)(?:,\d{1,2})?$/
    : /^(?:\d{1,3}(?:\.\d{3})*|\d+)$/
  if (!pattern.test(unsigned)) return NaN
  const num = Number(unsigned.replaceAll('.', '').replace(',', '.'))
  return neg ? -num : num
}

export function moneyText(raw: string) {
  const value = raw.trim().replace(/^Rp\s*/i, '')
  if (!value) return ''
  if (!/^[\d.,]+$/.test(value)) return value
  const grouped = /^[1-9]\d{0,2}(?:\.\d{3})+$/.test(value)
  if (
    !grouped &&
    value.includes('.') &&
    (value.includes(',') || value.split('.').length > 2) &&
    !/^\d{1,3}(?:\.\d{3})+,\d{0,2}$/.test(value)
  )
    return value
  const split = value.includes(',') ? value.split(',') : grouped ? [value] : value.split('.')
  const digits = split[0].replaceAll('.', '')
  if (split.length > 2 || (split[1]?.length ?? 0) > 2) return value
  return (
    (digits || '0').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.') +
    (split[1] === undefined ? '' : ',' + split[1])
  )
}
export function parseAmount(value: string) {
  if (!/^(?:\d{1,3}(?:\.\d{3})*|\d+)(?:,\d{1,2})?$/.test(value)) return NaN
  return Number(value.replaceAll('.', '').replace(',', '.'))
}

export function MoneyInput({
  id,
  name,
  label,
  initial,
  value,
  onValueChange,
  required = false,
  autoFocus = false,
  allowDecimal = false,
  allowNegative = false,
  min,
  max = MAX_MONEY,
  placeholder = '0',
  className = '',
}: {
  id?: string
  name?: string
  label: string
  initial?: number
  value?: string | number
  onValueChange?: (num: number | undefined, text: string) => void
  required?: boolean
  autoFocus?: boolean
  allowDecimal?: boolean
  allowNegative?: boolean
  min?: number
  max?: number
  placeholder?: string
  className?: string
}) {
  const autoId = useId()
  const inputId = id ?? autoId
  const opts = { allowDecimal, allowNegative }
  const isControlled = value !== undefined

  const [internal, setInternal] = useState(() =>
    initial !== undefined ? formatMoneyInput(initial, opts) : '',
  )
  const text = isControlled
    ? typeof value === 'number'
      ? formatMoneyInput(value, opts)
      : value === ''
        ? ''
        : formatMoneyInput(value, opts)
    : internal

  const ref = useRef<HTMLInputElement>(null)
  const parsed = parseMoneyInput(text, opts)
  const hasValue = text !== '' && text !== '-'
  const overMax = parsed !== undefined && !Number.isNaN(parsed) && Math.abs(parsed) > max
  const belowMin = min !== undefined && parsed !== undefined && !Number.isNaN(parsed) && parsed < min
  const invalidFormat = hasValue && Number.isNaN(parsed)
  const valid =
    (!required || (parsed !== undefined && !Number.isNaN(parsed))) &&
    !overMax &&
    !belowMin &&
    !invalidFormat

  useEffect(() => {
    if (!isControlled && initial !== undefined) {
      setInternal(formatMoneyInput(initial, opts))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial, isControlled])

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const el = e.currentTarget
    const raw = el.value
    const cursor = el.selectionStart ?? raw.length
    const tail = raw.slice(cursor).replace(/\./g, '').length
    const pastedDecimal =
      allowDecimal &&
      /^\d+\.\d{1,2}$/.test(raw) &&
      (text.length === 0 || (e.nativeEvent as InputEvent).inputType === 'insertFromPaste')
    const next = formatMoneyInput(pastedDecimal ? raw.replace('.', ',') : raw, opts)

    if (!isControlled) setInternal(next)
    const num = parseMoneyInput(next, opts)
    onValueChange?.(Number.isNaN(num) ? undefined : num, next)

    requestAnimationFrame(() => {
      if (el === ref.current && el.value === next) {
        let pos = next.length
        let left = tail
        while (left > 0 && pos > 0) {
          if (next[--pos] !== '.') left--
        }
        el.setSelectionRange(pos, pos)
      }
    })
  }

  const errorMessage = overMax
    ? `Maksimal Rp ${max.toLocaleString('id-ID')}.`
    : belowMin
      ? `Minimal Rp ${min?.toLocaleString('id-ID')}.`
      : invalidFormat
        ? 'Nominal tidak valid.'
        : ''

  return (
    <div className={'field ' + className}>
      <label htmlFor={inputId}>{label}</label>
      {name && (
        <input type="hidden" name={name} value={valid && parsed !== undefined ? String(parsed) : ''} />
      )}
      <span className="money-input">
        <span className="money-prefix" aria-hidden="true">
          Rp
        </span>
        <input
          id={inputId}
          ref={ref}
          type="text"
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          autoFocus={autoFocus}
          required={required}
          aria-invalid={hasValue && !valid}
          value={text}
          maxLength={26}
          placeholder={placeholder}
          autoComplete="off"
          onChange={handleChange}
        />
      </span>
      {hasValue && errorMessage && <small className="negative">{errorMessage}</small>}
    </div>
  )
}

export function Money({ initial }: { initial?: number }) {
  return (
    <MoneyInput
      id="cash"
      name="amount"
      label="Nominal (Rp)"
      className="span money"
      initial={initial}
      required
      autoFocus
      allowDecimal
      min={1}
    />
  )
}
