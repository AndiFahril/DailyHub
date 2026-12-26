export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadDataUrl(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}

export function parsePageRange(input: string, maxPages: number): number[] {
  const indices = new Set<number>()
  for (const raw of input.split(',')) {
    const part = raw.trim()
    if (!part) continue
    const match = /^(\d+)\s*-\s*(\d+)$/.exec(part)
    if (match) {
      const a = Math.max(1, Number(match[1]))
      const b = Math.min(maxPages, Number(match[2]))
      for (let i = a; i <= b; i++) indices.add(i - 1)
    } else if (/^\d+$/.test(part)) {
      const n = Number(part)
      if (n >= 1 && n <= maxPages) indices.add(n - 1)
    }
  }
  return Array.from(indices).sort((a, b) => a - b)
}

export function textStats(text: string) {
  const trimmed = text.trim()
  const words = trimmed ? trimmed.split(/\s+/).length : 0
  const chars = text.length
  const sentences = trimmed
    ? trimmed
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter(Boolean).length
    : 0
  const paragraphs = trimmed
    ? trimmed
        .split(/\n\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean).length
    : 0
  return { words, chars, sentences, paragraphs }
}

export function convertCase(text: string, mode: 'upper' | 'lower' | 'title' | 'sentence'): string {
  switch (mode) {
    case 'upper':
      return text.toUpperCase()
    case 'lower':
      return text.toLowerCase()
    case 'title':
      return text
        .toLowerCase()
        .replace(
          /(^|\s)([a-zA-Z\u00C0-\u024F])/g,
          (_, sep: string, ch: string) => sep + ch.toUpperCase(),
        )
    case 'sentence':
      return text
        .toLowerCase()
        .replace(
          /(^\s*|[.!?]\s+)([a-zA-Z\u00C0-\u024F])/g,
          (_, sep: string, ch: string) => sep + ch.toUpperCase(),
        )
  }
}

export type PasswordOptions = {
  length: number
  upper: boolean
  lower: boolean
  numbers: boolean
  symbols: boolean
  noSimilar: boolean
}

export function generatePassword(opts: PasswordOptions): string {
  let upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  let lower = 'abcdefghijklmnopqrstuvwxyz'
  let numbers = '0123456789'
  const symbols = '!@#$%^&*()-_=+[]{}'
  if (opts.noSimilar) {
    upper = upper.replace(/[OI]/g, '')
    lower = lower.replace(/[ol]/g, '')
    numbers = numbers.replace(/[01]/g, '')
  }
  const pools: string[] = []
  if (opts.upper) pools.push(upper)
  if (opts.lower) pools.push(lower)
  if (opts.numbers) pools.push(numbers)
  if (opts.symbols) pools.push(symbols)
  if (!pools.length) pools.push(lower)
  const all = pools.join('')
  const buf = new Uint32Array(opts.length)
  crypto.getRandomValues(buf)
  const chars: string[] = []
  for (let i = 0; i < opts.length; i++) {
    const pool = i < pools.length ? pools[i] : all
    chars.push(pool[buf[i] % pool.length])
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = buf[i] % (i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

export function passwordStrength(opts: PasswordOptions): {
  label: string
  tone: 'lime' | 'sky' | 'danger'
} {
  const kinds = [opts.upper, opts.lower, opts.numbers, opts.symbols].filter(Boolean).length
  const score = (opts.length >= 16 ? 2 : opts.length >= 12 ? 1 : 0) + kinds
  if (score >= 5) return { label: 'Kekuatan: Sangat kuat', tone: 'lime' }
  if (score >= 3) return { label: 'Kekuatan: Kuat', tone: 'sky' }
  return { label: 'Kekuatan: Lemah', tone: 'danger' }
}

export function hexToRgb(hex: string): string {
  const clean = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '0, 0, 0'
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `${r}, ${g}, ${b}`
}
