import { useEffect, useState } from 'react'
import { Download, Image as ImageIcon, Upload } from 'lucide-react'
import { Button, Check, Input, Panel, Select } from '../../components/ui/kit'
import { downloadBlob, formatBytes } from './helpers'

function loadImage(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => resolve({ img, url })
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Gagal membaca gambar.'))
    }
    img.src = url
  })
}

export function ImageCompressTool() {
  const [file, setFile] = useState<File | null>(null)
  const [dims, setDims] = useState({ w: 0, h: 0 })
  const [quality, setQuality] = useState(75)
  const [out, setOut] = useState<Blob | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!file) return
    let alive = true
    let objectUrl = ''
    loadImage(file)
      .then(({ img, url }) => {
        objectUrl = url
        if (!alive) return
        setDims({ w: img.naturalWidth, h: img.naturalHeight })
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')?.drawImage(img, 0, 0)
        const targetType = file.type === 'image/png' ? 'image/webp' : file.type || 'image/jpeg'
        canvas.toBlob(
          (blob) => {
            if (alive && blob) setOut(blob)
          },
          targetType,
          quality / 100,
        )
      })
      .catch(() => {
        if (alive) setError('Gagal memproses gambar.')
      })
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [file, quality])

  const savedPct =
    file && out && file.size > 0
      ? Math.max(0, Math.round(((file.size - out.size) / file.size) * 100))
      : 0

  return (
    <div className="stack">
      {!file ? (
        <label className="util-drop">
          <input
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              setError('')
              setFile(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
          <span className="util-drop-icon tone-sky" aria-hidden="true">
            <ImageIcon size={22} />
          </span>
          <b>Pilih gambar JPG, PNG, atau WebP</b>
          <small>Perkecil ukuran gambar langsung di browser tanpa unggah ke server</small>
        </label>
      ) : (
        <>
          <div className="panel between wrap">
            <div className="row">
              <span className="util-card-icon tone-sky" aria-hidden="true">
                <ImageIcon size={20} />
              </span>
              <div>
                <b>{file.name}</b>
                <small className="numeric">
                  {dims.w} × {dims.h} px · {file.type.replace('image/', '').toUpperCase()}
                </small>
              </div>
            </div>
            <label className="btn">
              <Upload size={15} />
              Ganti gambar
              <input
                type="file"
                hidden
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null)
                  e.target.value = ''
                }}
              />
            </label>
          </div>

          <Panel
            title="Kualitas kompresi"
            action={<span className="pill numeric">{quality}%</span>}
          >
            <div className="stack">
              <input
                aria-label="Kualitas kompresi"
                className="util-range"
                type="range"
                min={20}
                max={95}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
              />
              <div className="util-presets">
                <Button aria-pressed={quality === 50} onClick={() => setQuality(50)}>
                  Rendah (50%)
                </Button>
                <Button aria-pressed={quality === 75} onClick={() => setQuality(75)}>
                  Seimbang (75%)
                </Button>
                <Button aria-pressed={quality === 90} onClick={() => setQuality(90)}>
                  Tinggi (90%)
                </Button>
              </div>
            </div>
          </Panel>

          {out && (
            <>
              <div className="util-compare">
                <Panel title="Ukuran sebelum">
                  <div className="util-stat-big">{formatBytes(file.size)}</div>
                  <small>File asli belum dikompres</small>
                </Panel>
                <Panel
                  title="Ukuran sesudah"
                  action={
                    savedPct > 0 ? <span className="pill pill-warn">Hemat {savedPct}%</span> : undefined
                  }
                >
                  <div className="util-stat-big accent">{formatBytes(out.size)}</div>
                  <small>Siap diunduh</small>
                </Panel>
              </div>
              <div className="row" style={{ justifyContent: 'flex-end' }}>
                <Button
                  className="primary"
                  onClick={() => {
                    const ext = out.type === 'image/webp' ? 'webp' : 'jpg'
                    downloadBlob(out, file.name.replace(/\.[^.]+$/, `_kompres.${ext}`))
                  }}
                >
                  <Download size={16} />
                  Unduh hasil
                </Button>
              </div>
            </>
          )}
        </>
      )}
      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}
    </div>
  )
}

export function ImageResizeTool() {
  const [file, setFile] = useState<File | null>(null)
  const [orig, setOrig] = useState({ w: 0, h: 0 })
  const [width, setWidth] = useState(0)
  const [height, setHeight] = useState(0)
  const [lockRatio, setLockRatio] = useState(true)
  const [cropSquare, setCropSquare] = useState(false)

  async function pick(f: File | null) {
    if (!f) return
    const { img, url } = await loadImage(f)
    setFile(f)
    setOrig({ w: img.naturalWidth, h: img.naturalHeight })
    setWidth(img.naturalWidth)
    setHeight(img.naturalHeight)
    URL.revokeObjectURL(url)
  }

  async function exportResized() {
    if (!file || width < 1 || height < 1) return
    const { img, url } = await loadImage(file)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')!
      if (cropSquare) {
        const side = Math.min(img.naturalWidth, img.naturalHeight)
        const sx = (img.naturalWidth - side) / 2
        const sy = (img.naturalHeight - side) / 2
        ctx.drawImage(img, sx, sy, side, side, 0, 0, width, height)
      } else {
        ctx.drawImage(img, 0, 0, width, height)
      }
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, file.name.replace(/\.[^.]+$/, `_${width}x${height}.png`))
      }, 'image/png')
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <Panel title="Resize & Crop Gambar">
      <div className="stack">
        <label className="util-drop">
          <input
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              void pick(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
          <span className="util-drop-icon tone-sky" aria-hidden="true">
            <ImageIcon size={22} />
          </span>
          <b>{file ? file.name : 'Pilih gambar untuk ubah ukuran / potong'}</b>
          <small>{file ? `Ukuran asli: ${orig.w} × ${orig.h} px` : 'PNG, JPG, atau WebP'}</small>
        </label>

        {file && (
          <>
            <div className="form-grid">
              <Input
                label="Lebar (px)"
                type="number"
                min={1}
                max={8000}
                value={width}
                onChange={(e) => {
                  const w = Number(e.target.value)
                  setWidth(w)
                  if (lockRatio && orig.w > 0) setHeight(Math.max(1, Math.round((w * orig.h) / orig.w)))
                }}
              />
              <Input
                label="Tinggi (px)"
                type="number"
                min={1}
                max={8000}
                value={height}
                onChange={(e) => {
                  const h = Number(e.target.value)
                  setHeight(h)
                  if (lockRatio && orig.h > 0) setWidth(Math.max(1, Math.round((h * orig.w) / orig.h)))
                }}
              />
            </div>
            <div className="row wrap">
              <Check
                label="Kunci rasio aspek"
                checked={lockRatio}
                onChange={(e) => setLockRatio(e.target.checked)}
              />
              <Check
                label="Potong tengah persegi (1:1)"
                checked={cropSquare}
                onChange={(e) => {
                  const next = e.target.checked
                  setCropSquare(next)
                  if (next) {
                    const side = Math.min(width || orig.w, height || orig.h)
                    setWidth(side)
                    setHeight(side)
                  }
                }}
              />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button className="primary" onClick={exportResized}>
                <Download size={16} />
                Unduh hasil
              </Button>
            </div>
          </>
        )}
      </div>
    </Panel>
  )
}

export function ImageConvertTool() {
  const [file, setFile] = useState<File | null>(null)
  const [target, setTarget] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/webp')

  async function convert() {
    if (!file) return
    const { img, url } = await loadImage(file)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')!
      if (target === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
      }
      ctx.drawImage(img, 0, 0)
      const ext = target === 'image/png' ? 'png' : target === 'image/jpeg' ? 'jpg' : 'webp'
      canvas.toBlob(
        (blob) => {
          if (blob) downloadBlob(blob, file.name.replace(/\.[^.]+$/, `.${ext}`))
        },
        target,
        0.92,
      )
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <Panel title="Ubah Format Gambar">
      <div className="stack">
        <label className="util-drop">
          <input
            type="file"
            hidden
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
          <span className="util-drop-icon tone-sky" aria-hidden="true">
            <ImageIcon size={22} />
          </span>
          <b>{file ? file.name : 'Pilih gambar untuk dikonversi'}</b>
          <small>{file ? formatBytes(file.size) : 'Konversi antar PNG, JPG, dan WebP di browser'}</small>
        </label>

        {file && (
          <>
            <Select
              label="Format tujuan"
              value={target}
              onChange={(e) => setTarget(e.target.value as typeof target)}
            >
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPG</option>
              <option value="image/webp">WebP</option>
            </Select>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button className="primary" onClick={convert}>
                <Download size={16} />
                Konversi & Unduh
              </Button>
            </div>
          </>
        )}
      </div>
    </Panel>
  )
}
