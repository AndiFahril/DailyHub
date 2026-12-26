// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MoneyInput, formatMoneyInput, parseMoneyInput } from './Money'

afterEach(cleanup)

describe('formatMoneyInput & parseMoneyInput', () => {
  it('memformat ribuan id-ID dan menghapus nol di depan', () => {
    expect(formatMoneyInput('15000')).toBe('15.000')
    expect(formatMoneyInput('1500000')).toBe('1.500.000')
    expect(formatMoneyInput('007')).toBe('7')
    expect(formatMoneyInput('')).toBe('')
  })

  it('membersihkan paste seperti "Rp 1.500.000" dan mengabaikan huruf', () => {
    expect(formatMoneyInput('Rp 1.500.000')).toBe('1.500.000')
    expect(formatMoneyInput('abc12345xyz')).toBe('12.345')
    expect(parseMoneyInput('1.500.000')).toBe(1500000)
    expect(parseMoneyInput('')).toBeUndefined()
  })

  it('mendukung desimal dan nilai negatif bila diaktifkan', () => {
    expect(formatMoneyInput('12500,5', { allowDecimal: true })).toBe('12.500,5')
    expect(parseMoneyInput('12.500,5', { allowDecimal: true })).toBe(12500.5)
    expect(formatMoneyInput('-50000', { allowNegative: true })).toBe('-50.000')
    expect(parseMoneyInput('-50.000', { allowNegative: true })).toBe(-50000)
  })
})

describe('MoneyInput component', () => {
  it('mempertahankan pecahan saat menempel nominal desimal', () => {
    const { container } = render(<MoneyInput name="amount" label="Jumlah" allowDecimal />)
    const input = screen.getByLabelText('Jumlah') as HTMLInputElement
    fireEvent.change(input, { target: { value: '16250.25' } })
    expect(input.value).toBe('16.250,25')
    expect(container.querySelector<HTMLInputElement>('input[name=amount]')?.value).toBe('16250.25')
  })

  it('memformat saat mengetik, menyimpan nilai murni, dan menjaga kursor di tengah angka', async () => {
    const onChange = vi.fn()
    const { container } = render(<MoneyInput label="Nominal" name="amount" onValueChange={onChange} />)
    const input = screen.getByLabelText('Nominal') as HTMLInputElement
    expect(input.type).toBe('text')
    expect(input.inputMode).toBe('numeric')

    fireEvent.change(input, { target: { value: '15000', selectionStart: 5 } })
    expect(input.value).toBe('15.000')
    expect(onChange).toHaveBeenLastCalledWith(15000, '15.000')

    const hidden = container.querySelector('input[type="hidden"][name="amount"]') as HTMLInputElement
    expect(hidden.value).toBe('15000')

    // Edit in the middle: insert '2' after '1' -> '125.000', cursor stays right after '2'
    input.setSelectionRange(1, 1)
    fireEvent.change(input, { target: { value: '125.000', selectionStart: 2 } })
    await new Promise((r) => setTimeout(r, 20))
    expect(input.value).toBe('125.000')
    expect(input.selectionStart).toBe(2)
  })

  it('menampilkan pesan error saat melebihi batas maksimum dan tetap kosong saat dihapus', () => {
    render(<MoneyInput label="Nominal" name="amount" max={100000} />)
    const input = screen.getByLabelText('Nominal') as HTMLInputElement

    fireEvent.change(input, { target: { value: '250000', selectionStart: 6 } })
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByText(/Maksimal Rp 100\.000/)).toBeTruthy()

    fireEvent.change(input, { target: { value: '', selectionStart: 0 } })
    expect(input.value).toBe('')
  })
})
