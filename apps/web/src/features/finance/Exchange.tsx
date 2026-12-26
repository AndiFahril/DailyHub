import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { day, t, rp, fmt } from '@dailyhub/shared/i18n'
import { db, useLedger, open, toast } from '../../data/store'
import { Button, Modal, Input, Check, Table } from '../../components/ui/kit'
import { parseFile, toCSV, summary, download, restore, type Pack } from '../../data/exchange'
import { resetTimer } from '../notes/Focus'
import { encrypt } from '../../data/security'
import { problem } from '../../components/ui/submit'

export default function Exchange() {
  const { data, prefs } = useLedger()
  const [password, setPassword] = useState(''),
    [pack, setPack] = useState<Pack>(),
    [error, setError] = useState(''),
    [full, setFull] = useState(false),
    [busy, setBusy] = useState(false)

  async function act(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(problem(e))
    } finally {
      setBusy(false)
    }
  }

  async function backup() {
    if (password && password.length < 8) throw Error('Minimal 8 karakter untuk enkripsi.')
    const raw = JSON.stringify({ version: 1, prefs, rows: await db.rows.toArray() })
    download(
      password ? await encrypt(raw, password) : raw,
      'DailyHub-' + day() + '.json',
      'application/json',
    )
  }

  return (
    <Modal title="Impor & ekspor" wide>
      <div className="stack">
        <div>
          <Input
            type="password"
            label="Kata sandi cadangan JSON (opsional)"
            placeholder="Kosongkan jika tidak perlu enkripsi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <small style={{ marginTop: 6 }}>
            Isi untuk mengenkripsi atau membuka cadangan. PIN perangkat tidak diekspor.
          </small>
        </div>

        <div className="exchange-section">
          <h3>Ekspor data</h3>
          <div className="exchange-exports">
            <Button className="primary" disabled={busy} onClick={() => act(backup)}>
              <Download size={16} />
              Ekspor JSON
            </Button>
            <Button onClick={() => download(toCSV(data), 'Transaksi.csv', 'text/csv')}>
              Ekspor CSV
            </Button>
            <Button
              onClick={() =>
                act(async () =>
                  download(
                    (await import('@dailyhub/shared/ics')).toICS(data.event),
                    'Agenda.ics',
                    'text/calendar',
                  ),
                )
              }
            >
              Ekspor ICS
            </Button>
          </div>
          <small>
            CSV memuat transaksi tanpa foto. ICS memuat kegiatan. Gunakan JSON untuk cadangan lengkap.
          </small>
        </div>

        <div className="exchange-section">
          <h3>Impor cadangan</h3>
          <label className="pick-file exchange-drop">
            <Upload size={18} aria-hidden="true" />
            <span>Pilih berkas untuk diimpor (.json, .csv, .ics)</span>
            <input
              className="sr-only"
              type="file"
              disabled={busy}
              accept=".json,.csv,.ics"
              aria-label="Pilih berkas untuk diimpor"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                setPack(undefined)
                setFull(false)
                if (file) act(async () => setPack(await parseFile(file, password, data)))
              }}
            />
          </label>
        </div>

        {pack && (
          <div className="exchange-preview stack">
            <h3>Pratinjau impor</h3>
            <small>
              {summary(pack)
                .map(([k, n]) => n + ' ' + t[k])
                .join(' · ')}
            </small>
            <Table columns={['Jenis', 'Nama', 'Waktu', 'Nominal']}>
              {pack.rows.slice(0, 8).map((x) => (
                <tr key={x.id}>
                  <td>{t[x.kind]}</td>
                  <td>{x.name}</td>
                  <td className="numeric">{'start' in x ? fmt(x.start, 'd MMM yyyy HH:mm') : '–'}</td>
                  <td className="numeric">{'amount' in x ? rp(x.amount) : '–'}</td>
                </tr>
              ))}
            </Table>
            {pack.prefs ? (
              <>
                <Check
                  label="Pulihkan penuh dan ganti seluruh data akun"
                  checked={full}
                  onChange={(e) => setFull(e.target.checked)}
                />
                <small>
                  {full
                    ? 'Riwayat urungkan akan dibersihkan.'
                    : 'Data dengan ID yang sama akan diperbarui.'}
                </small>
              </>
            ) : (
              <small>Entri ditambahkan sebagai data baru. Mengimpor ulang dapat membuat duplikat.</small>
            )}
            <Button
              disabled={busy}
              className="primary"
              onClick={() =>
                act(async () => {
                  if (full && !confirm('Ganti seluruh data akun?')) return
                  await restore(pack, full)
                  if (full) resetTimer()
                  open()
                  toast('Impor berhasil')
                })
              }
            >
              {full ? 'Pulihkan cadangan' : 'Konfirmasi impor'}
            </Button>
          </div>
        )}
        <div role="alert" className="error">
          {error}
        </div>
      </div>
    </Modal>
  )
}
