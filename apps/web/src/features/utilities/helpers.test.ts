import { describe, expect, it } from 'vitest'
import {
  convertCase,
  formatBytes,
  generatePassword,
  hexToRgb,
  parsePageRange,
  passwordStrength,
  textStats,
} from './helpers'

describe('Quick Utilities helpers', () => {
  it('formats byte sizes cleanly', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(formatBytes(2 * 1024 * 1024)).toBe('2,00 MB')
  })

  it('parses PDF page ranges safely within bounds', () => {
    expect(parsePageRange('1-3, 5, 99', 6)).toEqual([0, 1, 2, 4])
    expect(parsePageRange('invalid', 5)).toEqual([])
  })

  it('counts words, chars, sentences, and paragraphs and converts casing', () => {
    const sample = 'Halo dunia. Ini tes kedua!\n\nParagraf baru.'
    expect(textStats(sample)).toEqual({ words: 7, chars: sample.length, sentences: 3, paragraphs: 2 })
    expect(convertCase('halo dunia', 'upper')).toBe('HALO DUNIA')
    expect(convertCase('HALO DUNIA', 'lower')).toBe('halo dunia')
    expect(convertCase('halo dunia', 'title')).toBe('Halo Dunia')
    expect(convertCase('HALO DUNIA. tes lagi', 'sentence')).toBe('Halo dunia. Tes lagi')
  })

  it('generates passwords matching options and converts hex to rgb', () => {
    const opts = {
      length: 20,
      upper: true,
      lower: true,
      numbers: true,
      symbols: true,
      noSimilar: true,
    }
    const pw = generatePassword(opts)
    expect(pw).toHaveLength(20)
    expect(/[0O1lI]/.test(pw)).toBe(false)
    expect(passwordStrength(opts).tone).toBe('lime')
    expect(hexToRgb('#3A4EFB')).toBe('58, 78, 251')
  })
})
