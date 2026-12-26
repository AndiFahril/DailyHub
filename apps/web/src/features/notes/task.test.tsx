// @vitest-environment jsdom
import { it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TaskLine } from './task'
import { organization } from '@dailyhub/shared/domain/schema'
it('menampilkan status tugas selesai dan prioritas', () => {
  render(
    <TaskLine
      r={{
        ...organization(),
        id: 'a',
        kind: 'task',
        status: 'Done',
        priority: 'Tinggi',
        name: 'Laporan',
        list: [],
        seconds: 10,
        due: '',
        estimate: 25,
        related: '',
        details: '',
      }}
    />,
  )
  expect((screen.getByLabelText('Selesai Laporan') as HTMLInputElement).checked).toBe(true)
  expect(screen.getByText('Tinggi')).toBeTruthy()
})
