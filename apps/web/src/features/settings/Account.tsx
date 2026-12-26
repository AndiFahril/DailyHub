import { Codes } from '../../Recovery'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { type z } from 'zod'
import { changePassword, ok, auditList } from '@dailyhub/shared/contracts'
import { useQuery } from '@tanstack/react-query'
import { fmt } from '@dailyhub/shared/i18n'
import { api, current, flush } from '../../data/client'
import { signOut } from '../../Gate'
import { Button, Input, Panel } from '../../components/ui/kit'
export function Account() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof changePassword>>({ resolver: zodResolver(changePassword) })
  const [audit, toggle] = useState(false)
  const history = useQuery({
    queryKey: ['audit'],
    queryFn: () => api('audit', auditList),
    enabled: audit,
    staleTime: 0,
  })
  return (
    <Panel title="Akun & keamanan">
      <div className="stack">
        <p>
          {current()?.email} · {current()?.zone}
        </p>
        <details>
          <summary>Ganti kata sandi</summary>
          <form
            className="stack"
            onSubmit={handleSubmit(async (fields) => {
              try {
                await flush()
                await api('auth/password', ok, fields)
                await signOut(true)
              } catch (e) {
                setError('root', { message: e instanceof Error ? e.message : 'Gagal menyimpan.' })
              }
            })}
          >
            <Input
              label="Kata sandi sekarang"
              type="password"
              autoComplete="current-password"
              {...register('current')}
            />
            <Input
              label="Kata sandi baru"
              type="password"
              autoComplete="new-password"
              {...register('next')}
            />
            {Object.values(errors).map((x, i) => (
              <small role="alert" key={i}>
                {x.message}
              </small>
            ))}
            <Button type="submit" disabled={isSubmitting}>
              Simpan dan akhiri semua sesi
            </Button>
          </form>
        </details>
        <Codes />
        <details onToggle={(e) => toggle(e.currentTarget.open)}>
          <summary>Riwayat perubahan</summary>
          {history.isLoading && <p>Memuat riwayat…</p>}
          {history.isError && <p role="alert">Tidak dapat membaca riwayat.</p>}
          {history.data?.length === 0 && <p>Belum ada perubahan.</p>}
          {history.data?.map((x) => (
            <div className="between line" key={x.id}>
              <span>
                {x.action} · {x.count}
              </span>
              <small>{fmt(x.at, 'd MMM yyyy HH:mm')}</small>
            </div>
          ))}
        </details>
        <Button onClick={() => signOut()}>Keluar dari akun</Button>
      </div>
    </Panel>
  )
}
