import { useEffect, useState } from 'react'
import { Copy, Download, RefreshCw } from 'lucide-react'
import QRCode from 'qrcode'
import { Button, Check, IconButton, Input, Modal, Panel } from '../../components/ui/kit'
import { toast } from '../../data/store'
import {
  downloadDataUrl,
  generatePassword,
  hexToRgb,
  passwordStrength,
  type PasswordOptions,
} from './helpers'

export function PasswordTool() {
  const [opts, setOpts] = useState<PasswordOptions>({
    length: 16,
    upper: true,
    lower: true,
    numbers: true,
    symbols: true,
    noSimilar: false,
  })
  const [pw, setPw] = useState(() => generatePassword(opts))
  const strength = passwordStrength(opts)

  function update(patch: Partial<PasswordOptions>) {
    const next = { ...opts, ...patch }
    setOpts(next)
    setPw(generatePassword(next))
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(pw)
      toast('Kata sandi disalin')
    } catch {
      toast('Gagal menyalin kata sandi.')
    }
  }

  const badgeClass =
    strength.tone === 'lime'
      ? 'pill pill-warn'
      : strength.tone === 'sky'
        ? 'pill pill-sky'
        : 'pill pill-danger'

  return (
    <div className="stack">
      <Panel title="Hasil kata sandi">
        <div className="stack">
          <div className="pw-output">
            <code>{pw}</code>
            <IconButton label="Buat ulang kata sandi" onClick={() => setPw(generatePassword(opts))}>
              <RefreshCw size={16} />
            </IconButton>
            <Button className="primary" onClick={copy}>
              <Copy size={16} />
              Salin
            </Button>
          </div>
          <div className="between">
            <span className={badgeClass}>{strength.label}</span>
            <small className="numeric">{pw.length} karakter</small>
          </div>
        </div>
      </Panel>

      <Panel title="Pengaturan kata sandi">
        <div className="stack">
          <div className="between">
            <label htmlFor="pw-len">Panjang kata sandi</label>
            <span className="pill numeric">{opts.length}</span>
          </div>
          <input
            id="pw-len"
            className="util-range"
            type="range"
            min={8}
            max={64}
            value={opts.length}
            onChange={(e) => update({ length: Number(e.target.value) })}
          />
          <div className="pw-checks">
            <Check
              label="Huruf besar (A–Z)"
              checked={opts.upper}
              onChange={(e) => update({ upper: e.target.checked })}
            />
            <Check
              label="Huruf kecil (a–z)"
              checked={opts.lower}
              onChange={(e) => update({ lower: e.target.checked })}
            />
            <Check
              label="Angka (0–9)"
              checked={opts.numbers}
              onChange={(e) => update({ numbers: e.target.checked })}
            />
            <Check
              label="Simbol (!@#$%)"
              checked={opts.symbols}
              onChange={(e) => update({ symbols: e.target.checked })}
            />
            <div className="span">
              <Check
                label="Hindari karakter mirip (0, O, 1, l, I)"
                checked={opts.noSimilar}
                onChange={(e) => update({ noSimilar: e.target.checked })}
              />
            </div>
          </div>
        </div>
      </Panel>
    </div>
  )
}

export function QrModal({ onClose }: { onClose: () => void }) {
  const [value, setValue] = useState('https://dailyhub.id')
  const [dataUrl, setDataUrl] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const text = value.trim()
    if (!text) {
      setDataUrl('')
      setError('')
      return
    }
    QRCode.toDataURL(text, { width: 512, margin: 2, color: { dark: '#252943', light: '#FFFFFF' } })
      .then((url) => {
        if (!cancelled) {
          setDataUrl(url)
          setError('')
        }
      })
      .catch(() => {
        if (!cancelled) setError('Teks terlalu panjang untuk kode QR.')
      })
    return () => {
      cancelled = true
    }
  }, [value])

  return (
    <Modal title="QR Code" onClose={onClose}>
      <div className="stack">
        <Input
          label="Teks atau tautan"
          placeholder="https://…"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="qr-preview">
          {dataUrl ? (
            <>
              <img src={dataUrl} alt="Pratinjau QR Code" width={220} height={220} />
              <small>Pratinjau PNG · 512 × 512 px</small>
            </>
          ) : (
            <small>{error || 'Masukkan teks atau tautan untuk membuat kode QR.'}</small>
          )}
        </div>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <Button onClick={onClose}>Tutup</Button>
          <Button
            className="primary"
            disabled={!dataUrl}
            onClick={() => downloadDataUrl(dataUrl, 'dailyhub-qr.png')}
          >
            <Download size={16} />
            Unduh
          </Button>
        </div>
      </div>
    </Modal>
  )
}

const QUICK_PALETTE = [
  ['#3A4EFB', 'Primary Blue'],
  ['#33A4FA', 'Sky Blue'],
  ['#E3FF3B', 'Neon Lime'],
  ['#252943', 'Midnight Navy'],
  ['#C9363B', 'Merah Aksen'],
  ['#DEE0ED', 'Gray-Blue'],
] as const

export function ColorPickerModal({ onClose }: { onClose: () => void }) {
  const [hex, setHex] = useState('#3A4EFB')
  const matched = QUICK_PALETTE.find(([c]) => c.toLowerCase() === hex.toLowerCase())
  const rgb = hexToRgb(hex)

  async function copy(val: string, label: string) {
    try {
      await navigator.clipboard.writeText(val)
      toast(`${label} disalin`)
    } catch {
      toast('Gagal menyalin.')
    }
  }

  return (
    <Modal title="Color Picker" onClose={onClose}>
      <div className="stack">
        <div className="color-hero">
          <input
            aria-label="Pilih warna kustom"
            type="color"
            className="color-swatch-lg"
            value={hex}
            onChange={(e) => setHex(e.target.value.toUpperCase())}
          />
          <div>
            <b>{matched ? matched[1] : 'Warna kustom'}</b>
            <small>Klik kotak warna atau pilih dari palet cepat</small>
          </div>
        </div>

        <div className="stack" style={{ gap: 8 }}>
          <small>Palet cepat</small>
          <div className="color-palette">
            {QUICK_PALETTE.map(([code, label]) => (
              <button
                key={code}
                type="button"
                aria-label={label}
                aria-pressed={hex.toLowerCase() === code.toLowerCase()}
                className="color-swatch"
                style={{ background: code }}
                onClick={() => setHex(code)}
              />
            ))}
          </div>
        </div>

        <div className="row end">
          <div className="grow">
            <Input
              label="HEX"
              value={hex}
              onChange={(e) => setHex(e.target.value.toUpperCase())}
            />
          </div>
          <Button onClick={() => copy(hex, 'Kode HEX')}>
            <Copy size={15} />
            Salin
          </Button>
        </div>

        <div className="row end">
          <div className="grow">
            <Input label="RGB" value={rgb} readOnly />
          </div>
          <Button onClick={() => copy(`rgb(${rgb})`, 'Kode RGB')}>
            <Copy size={15} />
            Salin
          </Button>
        </div>

        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <Button className="primary" onClick={onClose}>
            Selesai
          </Button>
        </div>
      </div>
    </Modal>
  )
}
