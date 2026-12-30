// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Input, Tabs } from './kit'
import { Combo } from './Combo'
it('mengaitkan label dan kontrol serta memilih tab', () => {
  const select = vi.fn()
  render(
    <>
      <Input label="Judul" />
      <Tabs items={['Bulan', 'Hari']} value="Hari" onChange={select} />
    </>,
  )
  expect(screen.getByLabelText('Judul').tagName).toBe('INPUT')
  fireEvent.click(screen.getByText('Bulan'))
  expect(select).toHaveBeenCalledWith('Bulan')
})
it('membuka dan memilih opsi pada Combo', () => {
  const onPick = vi.fn()
  render(
    <Combo
      label="Dompet"
      items={[
        { id: 'w1', name: 'Dana' },
        { id: 'w2', name: 'Tunai' },
      ]}
      onPick={onPick}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Pilihan Dompet' }))
  expect(screen.getByRole('listbox', { name: 'Dompet' })).toBeTruthy()
  fireEvent.click(screen.getByRole('option', { name: 'Tunai' }))
  expect(onPick).toHaveBeenCalledWith('w2')
})
