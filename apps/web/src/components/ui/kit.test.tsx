// @vitest-environment jsdom
import { render, screen, fireEvent } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Input, Tabs } from './kit'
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
