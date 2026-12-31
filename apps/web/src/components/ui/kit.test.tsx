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
it('menempelkan dropdown Combo tepat di atas input di dalam modal saat ruang bawah sempit', () => {
  const prevVV = window.visualViewport
  Object.defineProperty(window, 'visualViewport', {
    configurable: true,
    value: {
      offsetTop: 0,
      offsetLeft: 0,
      width: 390,
      height: 480,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  })
  try {
    const { container } = render(
      <dialog open>
        <Combo label="Kategori" items={[{ id: 'c1', name: 'Makanan' }]} />
      </dialog>,
    )
    const dialog = container.querySelector('dialog')!
    const box = container.querySelector('.combo-box')!
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      left: 16,
      top: 60,
      right: 374,
      bottom: 560,
      width: 358,
      height: 500,
      x: 16,
      y: 60,
      toJSON: () => {},
    })
    vi.spyOn(box, 'getBoundingClientRect').mockReturnValue({
      left: 36,
      top: 410,
      right: 354,
      bottom: 454,
      width: 318,
      height: 44,
      x: 36,
      y: 410,
      toJSON: () => {},
    })
    fireEvent.click(screen.getByRole('button', { name: 'Pilihan Kategori' }))
    const pop = screen.getByRole('listbox', { name: 'Kategori' })
    expect(pop.style.position).toBe('absolute')
    expect(pop.style.left).toBe('20px')
    expect(pop.style.width).toBe('318px')
    expect(pop.style.top).toBe('346px')
    expect(pop.style.translate).toBe('0 -100%')
  } finally {
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: prevVV })
  }
})
