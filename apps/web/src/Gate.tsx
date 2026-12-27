import { Forgot } from './Recovery'
import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { type z } from 'zod'
import {
  ok,
  mode,
  credentials,
  registration,
  user,
  version,
  snapshot,
  type Viewer,
} from '@dailyhub/shared/contracts'
import { todayZone } from '@dailyhub/shared/domain/schema'
import { KeyRound } from 'lucide-react'
import { api, bind, HttpError, flush, current } from './data/client'
import { resetTimer } from './features/notes/Focus'
import { db, selectCache, useUI } from './data/store'
import { Button, Input, Loading } from './components/ui/kit'
const key = 'll-viewer'
export async function signOut(changed = false) {
  await flush()
  if (!changed) await api('auth/logout', ok, {}, false)
  localStorage.removeItem(key)
  for (const k of ['ll-running', 'll-task', 'll-last', 'll-pin', 'll-device-owner'])
    localStorage.removeItem(k)
  await db.delete()
  location.hash = ''
  location.reload()
}
async function hydrate(account: Viewer, offline = false) {
  if (localStorage.getItem('ll-device-owner') !== account.id) {
    resetTimer()
    for (const k of ['ll-last', 'll-pin']) localStorage.removeItem(k)
    localStorage.setItem('ll-device-owner', account.id)
    useUI.setState({ locked: false, pinEnabled: false })
  }
  selectCache(account.id)
  if (!offline) {
    bind(account, -1)
    await api('finance/posting', version, {})
    const result = await api('snapshot', snapshot)
    await db.transaction('rw', db.rows, db.prefs, async () => {
      await db.rows.clear()
      await db.rows.bulkPut(result.rows)
      await db.prefs.put(result.prefs, 'app')
    })
    bind(account, result.revision)
    localStorage.setItem(key, JSON.stringify(account))
  } else {
    if (!(await db.prefs.get('app'))) throw Error('Belum ada salinan luring pada perangkat ini.')
    bind(account, -1)
    window.addEventListener('online', () => location.reload(), { once: true })
  }
  return account
}
async function bootstrap() {
  const cached = localStorage.getItem(key)
  if (!navigator.onLine && cached) return hydrate(user.parse(JSON.parse(cached)), true)
  const account = await api('auth/resume', user.nullable(), {}, false)
  if (!account) {
    localStorage.removeItem(key)
    return null
  }
  return hydrate(account)
}
window.addEventListener('storage', (e) => {
  if (e.key === key && e.newValue !== JSON.stringify(current())) location.reload()
})
function Login({ options }: { options: z.infer<typeof mode> }) {
  const [forgot, recover] = useState(false)
  const personal = options.mode === 'personal'
  const [create, toggle] = useState(personal && options.registration)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
    clearErrors,
    setValue,
  } = useForm<z.infer<typeof registration>>({
    resolver: zodResolver(
      create ? registration : registration.extend({ password: credentials.shape.password }),
    ),
    defaultValues: { zone: todayZone, name: create ? '' : 'Pengguna' },
  })
  const submit = handleSubmit(async (fields) => {
    try {
      await api('auth/' + (create ? 'register' : 'login'), user, fields, false)
      location.reload()
    } catch (e) {
      setError('root', {
        message: e instanceof HttpError ? e.message : 'Gagal terhubung. Periksa koneksi.',
      })
    }
  })
  return (
    <main className="entry">
      <section className="cover">
        <div className="brand">
          <img src="/mark.svg" alt="" />
          DailyHub
        </div>
        <svg className="etch" aria-hidden="true" viewBox="-204 -204 408 408">
          {Array.from({ length: 90 }, (_, i) => (
            <ellipse
              key={i}
              stroke="currentColor"
              strokeWidth=".65"
              fill="none"
              cx="77"
              cy="0"
              rx="120"
              ry="64"
              transform={'rotate(' + i * 4 + ')'}
            />
          ))}
        </svg>
        <div>
          <h1>
            Uang, waktu,
            <br />
            dan rencana.
          </h1>
          <p>Satu buku untuk mencatatnya.</p>
        </div>
      </section>
      {forgot ? (
        <Forgot emailReset={options.emailReset} back={() => recover(false)} />
      ) : (
        <form onSubmit={submit} noValidate className="stack">
          <span className="eyebrow">
            <KeyRound size={16} />
            {personal ? 'Edisi pribadi' : 'Ruang pribadi'}
          </span>
          <h2>{create ? (personal ? 'Buat akun pemilik' : 'Daftar akun') : 'Masuk ke DailyHub'}</h2>
          {create && <Input label="Nama" {...register('name')} />}
          <Input label="Surel" type="email" autoComplete="email" {...register('email')} />
          <Input
            label="Kata sandi"
            type="password"
            autoComplete={create ? 'new-password' : 'current-password'}
            {...register('password')}
          />
          {create && <small>Gunakan minimal 12 karakter.</small>}
          {create && options.requiresCode && (
            <>
              <Input
                label={personal ? 'Kode pemilik' : 'Kode undangan'}
                type="password"
                autoComplete="off"
                {...register('code')}
              />
              {personal && <small>Salin BOOTSTRAP_CODE dari berkas .env di server.</small>}
            </>
          )}
          {Object.values(errors).map((e, i) => (
            <div className="error" role="alert" key={i}>
              {e?.message?.startsWith('Too ') ? 'Periksa panjang nama dan isian akun.' : e?.message}
            </div>
          ))}
          <Button disabled={isSubmitting} type="submit" className="primary">
            {isSubmitting ? 'Memeriksa…' : create ? 'Buat akun' : 'Masuk'}
          </Button>
          {!create && (
            <button
              className="text-link"
              type="button"
              onClick={() => {
                setValue('password', '')
                recover(true)
              }}
            >
              Lupa password?
            </button>
          )}
          {!personal && options.registration && (
            <button
              type="button"
              className="text-link"
              onClick={() => {
                clearErrors()
                setValue('name', create ? 'Pengguna' : '')
                toggle(!create)
              }}
            >
              {create ? 'Sudah punya akun? Masuk' : 'Buat akun baru'}
            </button>
          )}
        </form>
      )}
    </main>
  )
}
export default function Gate({ children }: { children: ReactNode }) {
  const session = useQuery({ queryKey: ['session'], queryFn: bootstrap })
  const options = useQuery({
    queryKey: ['mode'],
    queryFn: () => api('auth/mode', mode),
    enabled: session.data === null,
  })
  if (session.isError || options.isError)
    return (
      <main className="locked">
        <section className="panel stack lock-card">
          <h1>Koneksi terputus</h1>
          <p>Periksa layanan API dan sambungan internet.</p>
          <Button className="primary" onClick={() => location.reload()}>
            Coba lagi
          </Button>
        </section>
      </main>
    )
  if (session.data) return children
  return options.data ? <Login options={options.data} /> : <Loading />
}
