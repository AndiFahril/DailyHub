import { useState } from 'react'
import { ok, recoveryCodes, newPassword } from '@dailyhub/shared/contracts'
import { api } from './data/client'
import { Button, Input } from './components/ui/kit'
const message = (e: unknown) => (e instanceof Error ? e.message : 'Permintaan gagal.')
export function Codes() {
  const [codes, set] = useState<string[]>([])
  const [notice, say] = useState('')
  const [busy, wait] = useState(false)
  const text = codes.join('\n')
  return (
    <details
      className="settings-details"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          set([])
          say('')
          e.currentTarget.querySelector('form')?.reset()
        }
      }}
    >
      <summary>Kode pemulihan</summary>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          const form = e.currentTarget
          const current = new FormData(form).get('current')
          form.reset()
          wait(true)
          say('')
          set([])
          try {
            const result = await api('auth/codes', recoveryCodes, { current })
            if (form.closest('details')?.open) set(result.codes)
          } catch (err) {
            say(message(err))
          } finally {
            wait(false)
          }
        }}
      >
        <p>Membuat 10 kode baru akan membatalkan seluruh kode pemulihan sebelumnya.</p>
        <Input
          label="Konfirmasi kata sandi"
          name="current"
          type="password"
          required
          autoComplete="current-password"
        />
        <Button type="submit" disabled={busy}>
          Buat kode baru
        </Button>
        {codes.length > 0 && (
          <>
            <p>
              Simpan di tempat aman. Setiap kode hanya bisa dipakai sekali dan tidak bisa ditampilkan
              kembali.
            </p>
            {codes.map((code) => (
              <code key={code} style={{ fontFamily: 'var(--mono)', overflowWrap: 'anywhere' }}>
                {code}
              </code>
            ))}
            <Button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(text)
                  say('Kode disalin.')
                } catch {
                  say('Salin kode secara manual atau unduh berkas.')
                }
              }}
            >
              Salin kode
            </Button>
            <a
              className="btn"
              download="dailyhub-pemulihan.txt"
              href={'data:text/plain;charset=utf-8,' + encodeURIComponent(text)}
            >
              Unduh kode
            </a>
            <Button
              onClick={() => {
                set([])
                say('')
              }}
            >
              Sudah disimpan
            </Button>
          </>
        )}
        <small role="status">{notice}</small>
      </form>
    </details>
  )
}
export function Forgot({ emailReset, back }: { emailReset: boolean; back: () => void }) {
  const [notice, say] = useState('')
  const [busy, wait] = useState(false)
  const [done, finish] = useState(false)
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault()
        const form = e.currentTarget
        const data = Object.fromEntries(new FormData(form))
        const email = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('name') === 'send'
        wait(true)
        say('')
        try {
          if (email) {
            await api('auth/email', ok, { email: data.email }, false)
            say('Jika akun tersedia, periksa surel untuk kode yang berlaku 15 menit.')
          } else {
            const result = newPassword.safeParse(data.next)
            if (!result.success) {
              say(result.error.issues[0].message)
              return
            }
            await api('auth/reset', ok, data, false)
            form.reset()
            finish(true)
            say('Kata sandi diperbarui. Silakan masuk kembali.')
          }
        } catch (err) {
          say(message(err))
        } finally {
          wait(false)
        }
      }}
    >
      <h2>Pulihkan akun</h2>
      {!done && (
        <>
          <Input label="Surel" name="email" type="email" required autoComplete="email" />
          <Input label="Kode pemulihan" name="code" required autoComplete="one-time-code" />
          <Input
            label="Kata sandi baru"
            name="next"
            type="password"
            required
            autoComplete="new-password"
          />
          <small>Gunakan frasa unik sepanjang 12–160 karakter.</small>
          <Button disabled={busy} className="primary" type="submit">
            Atur ulang kata sandi
          </Button>
          {emailReset && (
            <Button name="send" type="submit" formNoValidate disabled={busy}>
              Kirim kode lewat surel
            </Button>
          )}
        </>
      )}
      <small role="status">{notice}</small>
      <Button disabled={busy} onClick={back}>
        Kembali masuk
      </Button>
    </form>
  )
}
