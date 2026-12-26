import { useState, type FormEvent } from 'react'
import { ZodError } from 'zod'
import { open } from '../../data/store'
export function problem(e: unknown) {
  return e instanceof ZodError
    ? e.issues
        .map((i) => (i.code === 'custom' ? i.message : 'Data tidak valid (' + i.path.join('.') + ')'))
        .join(', ')
    : e instanceof Error
      ? e.message
      : 'Gagal menyimpan data'
}
export function useSubmit(save: (form: FormData) => Promise<void>) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy || e.currentTarget.querySelector('button[type=submit]:disabled')) return
    const dialog = e.currentTarget.closest('dialog')
    setBusy(true)
    try {
      await save(new FormData(e.currentTarget))
      if (dialog) {
        if (!dialog.isConnected) return
        delete dialog.dataset.dirty
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          dialog.dataset.closing = ''
          await new Promise((resolve) => setTimeout(resolve, 150))
          if (!dialog.isConnected) return
        }
      }
      open()
    } catch (e) {
      setError(problem(e))
      setBusy(false)
    }
  }
  return { submit, feedback: { busy, error } }
}
export const read = (fd: FormData, key: string) => String(fd.get(key) ?? '').trim()
