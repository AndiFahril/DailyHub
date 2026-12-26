import { Theme } from '../../components/ui/Theme'
import { useState, type FormEvent } from 'react'
import { Account } from './Account'
import { current } from '../../data/client'
import { todayZone, type Prefs } from '@dailyhub/shared/domain/schema'
import { Download } from 'lucide-react'
import { commit, db, configure, open, toast, useLedger, useUI, wipeDemo } from '../../data/store'
import { pinHash } from '../../data/security'
import { allowNotifications } from '../../data/runtime'
import { Button, Input, Select, Panel, PageTitle, Check } from '../../components/ui/kit'
export async function verify(value: string) {
  const saved = localStorage.getItem('ll-pin')
  return !saved || saved === (await pinHash(value, saved.split('.')[0]))
}
export function Lock() {
  const [error, set] = useState(''),
    [wait, hold] = useState(false)
  return (
    <main className="locked">
      <form
        className="panel stack"
        onSubmit={async (e) => {
          e.preventDefault()
          hold(true)
          const ok = await verify(String(new FormData(e.currentTarget).get('pin')))
          if (ok) useUI.setState({ locked: false })
          else {
            set('PIN tidak sesuai. Coba kembali.')
            setTimeout(() => hold(false), 1200)
          }
        }}
      >
        <img width="42" src="/mark.svg" alt="" />
        <h1>DailyHub</h1>
        <Input
          label="PIN aplikasi"
          name="pin"
          autoComplete="current-password"
          inputMode="numeric"
          type="password"
          required
        />
        <p role="alert" className="error">
          {error}
        </p>
        <Button disabled={wait} className="primary" type="submit">
          Buka kunci
        </Button>
      </form>
    </main>
  )
}
export function Intro() {
  const { data } = useLedger()
  const [busy, setBusy] = useState(false)
  async function start(demo: boolean) {
    setBusy(true)
    try {
      await starter(demo)
      open()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="stack">
      <p>
        Pakai tombol Tambah untuk mencatat transaksi, agenda, tugas, atau catatan. Tekan Ctrl/Cmd + K
        untuk mencari apa saja.
      </p>
      {Object.values(data).every((x) => !x.length) && (
        <Button className="primary" disabled={busy} onClick={() => start(true)}>
          Muat data demo
        </Button>
      )}
      <Button disabled={busy} onClick={() => start(false)}>
        Mulai kosong
      </Button>
    </div>
  )
}
export async function starter(demo: boolean) {
  const existing = await db.rows.count()
  if (!existing || demo) {
    const list = (await import('@dailyhub/shared/seed')).seed(new Date())
    if (demo)
      await commit(
        (await import('@dailyhub/shared/demo')).realisticDemoRows(
          await db.rows.toArray(),
          new Date(),
          current()?.zone ?? todayZone,
        ),
        [],
        'Data demo dimuat',
      )
    else
      await commit(
        list
          .filter((r) => r.kind === 'category' || r.id === 'cash')
          .map((r) => ({ ...r, demo: false, ...(r.kind === 'wallet' ? { opening: 0 } : {}) })),
        [],
        '',
        false,
      )
  }
  await configure({ welcome: false })
}
export default function Settings() {
  const { data, prefs } = useLedger()
  const [pin, set] = useState(!!localStorage.getItem('ll-pin'))
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget,
      fd = new FormData(form),
      next = String(fd.get('pin'))
    if (!(await verify(String(fd.get('old'))))) return toast('PIN lama tidak cocok.')
    if (next) {
      localStorage.setItem('ll-pin', await pinHash(next))
      set(true)
    } else {
      localStorage.removeItem('ll-pin')
      set(false)
    }
    useUI.setState({ pinEnabled: !!next })
    form.reset()
    toast('Pengaturan PIN diperbarui')
  }
  return (
    <>
      <PageTitle title="Pengaturan" detail="Akun, tampilan dan cadangan">
        <Button onClick={() => open('tour')}>Panduan singkat</Button>
      </PageTitle>
      <div className="settings">
        <Panel title="Profil & tampilan">
          <div className="stack">
            <form
              className="row end"
              onSubmit={(e) => {
                e.preventDefault()
                const name = String(new FormData(e.currentTarget).get('name')).trim()
                if (name) void configure({ name }).then(() => toast('Nama diperbarui'))
              }}
            >
              <Input
                key={prefs.name}
                label="Nama"
                name="name"
                required
                maxLength={60}
                defaultValue={prefs.name}
              />
              <Button type="submit">Simpan</Button>
            </form>
            <Theme />
            <Select
              label="Kepadatan"
              value={prefs.density}
              onChange={(e) => configure({ density: e.target.value as Prefs['density'] })}
            >
              <option value="nyaman">Nyaman</option>
              <option value="ringkas">Ringkas</option>
            </Select>
          </div>
        </Panel>
        <Account />
        <Panel title="Pengingat">
          <div className="stack">
            <Check
              label="Notifikasi browser"
              checked={prefs.notify}
              onChange={async (e) => {
                const enabled = e.target.checked
                if (enabled && !(await allowNotifications()))
                  return toast('Izinkan notifikasi di pengaturan browser.')
                localStorage.setItem('ll-last', String(Date.now()))
                await configure({ notify: enabled })
              }}
            />
            <p>Memeriksa pengingat aktif saat aplikasi dibuka.</p>
          </div>
        </Panel>
        <Panel title="Kunci aplikasi">
          <form className="stack" onSubmit={save}>
            <p>PIN mengunci tampilan aplikasi di perangkat ini.</p>
            {pin && (
              <Input
                label="PIN lama"
                name="old"
                required
                inputMode="numeric"
                type="password"
                autoComplete="current-password"
              />
            )}
            <Input
              label={'PIN baru (4–12 angka)' + (pin ? ' · kosongkan untuk menonaktifkan' : '')}
              name="pin"
              pattern="[0-9]{4,12}"
              required={!pin}
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
            />
            <Button type="submit" className="primary">
              Simpan PIN
            </Button>
          </form>
        </Panel>
        <Panel title="Data & cadangan">
          <div className="stack">
            <Button onClick={() => open('data')}>
              <Download />
              Impor / Ekspor & cadangan
            </Button>
            {Object.values(data).some((rows) => rows.some((r) => r.demo)) ? (
              <Button className="danger" onClick={wipeDemo}>
                Hapus data demo
              </Button>
            ) : (
              <Button onClick={() => starter(true)}>Muat data demo</Button>
            )}
          </div>
        </Panel>
      </div>
    </>
  )
}
