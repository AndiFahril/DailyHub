import { useEffect, useRef, useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import * as pdfjs from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ChevronDown, ChevronUp, Download, FileText, Image as ImageIcon, Upload, X } from 'lucide-react'
import { day } from '@dailyhub/shared/i18n'
import { Button, Empty, IconButton, Input, Panel, Select } from '../../components/ui/kit'
import { toast } from '../../data/store'
import { downloadBlob, downloadDataUrl, formatBytes, parsePageRange } from './helpers'

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc

const MAX_FILE_BYTES = 25 * 1024 * 1024

type PdfEntry = { id: string; file: File; pages: number }

export function PdfMergeTool() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<PdfEntry[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  async function addFiles(list: FileList | null) {
    if (!list?.length) return
    setError('')
    const added: PdfEntry[] = []
    for (const file of Array.from(list)) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setError('Hanya berkas PDF yang didukung.')
        continue
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(`${file.name} melebihi batas 25 MB.`)
        continue
      }
      try {
        const doc = await PDFDocument.load(await file.arrayBuffer())
        added.push({ id: crypto.randomUUID(), file, pages: doc.getPageCount() })
      } catch {
        setError(`Gagal membaca ${file.name}. Pastikan PDF tidak terkunci kata sandi.`)
      }
    }
    if (added.length) setFiles((prev) => [...prev, ...added])
  }

  function move(i: number, j: number) {
    setFiles((prev) => {
      const next = [...prev]
      const [item] = next.splice(i, 1)
      next.splice(j, 0, item)
      return next
    })
  }

  async function merge() {
    if (files.length < 2) return
    setBusy(true)
    setError('')
    try {
      const out = await PDFDocument.create()
      for (const entry of files) {
        const src = await PDFDocument.load(await entry.file.arrayBuffer())
        const copied = await out.copyPages(src, src.getPageIndices())
        copied.forEach((p) => out.addPage(p))
      }
      const bytes = await out.save({ useObjectStreams: true })
      const outName = `Gabungan_DailyHub_${day()}.pdf`
      downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }), outName)
      toast('PDF berhasil digabungkan')
    } catch {
      setError('Gagal menggabungkan berkas PDF.')
    } finally {
      setBusy(false)
    }
  }

  const totalPages = files.reduce((s, f) => s + f.pages, 0)
  const totalBytes = files.reduce((s, f) => s + f.file.size, 0)

  return (
    <div className="stack">
      <div
        className={'util-drop' + (dragging ? ' dragging' : '')}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          void addFiles(e.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          hidden
          multiple
          accept="application/pdf,.pdf"
          onChange={(e) => {
            void addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <span className="util-drop-icon" aria-hidden="true">
          <FileText size={22} />
        </span>
        <b>Seret dan lepas file PDF di sini</b>
        <small>Maksimal 25 MB per file · Diproses langsung di browser</small>
        <Button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            inputRef.current?.click()
          }}
        >
          <Upload size={15} />
          Pilih file PDF
        </Button>
      </div>

      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}

      <Panel
        title={`Daftar File (${files.length})`}
        action={
          files.length > 0 ? (
            <small className="numeric">
              Total: {totalPages} halaman · {formatBytes(totalBytes)}
            </small>
          ) : undefined
        }
      >
        <div className="stack">
          {files.length ? (
            <div className="util-file-list">
              {files.map((f, i) => (
                <div className="util-file-row" key={f.id}>
                  <span className="util-file-idx">{i + 1}</span>
                  <FileText size={16} aria-hidden="true" />
                  <b className="grow left">{f.file.name}</b>
                  <small className="numeric">
                    {f.pages} hal · {formatBytes(f.file.size)}
                  </small>
                  <IconButton label="Naikkan urutan" disabled={i === 0} onClick={() => move(i, i - 1)}>
                    <ChevronUp size={16} />
                  </IconButton>
                  <IconButton
                    label="Turunkan urutan"
                    disabled={i === files.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ChevronDown size={16} />
                  </IconButton>
                  <IconButton
                    label={'Hapus ' + f.file.name}
                    onClick={() => setFiles((prev) => prev.filter((x) => x.id !== f.id))}
                  >
                    <X size={16} />
                  </IconButton>
                </div>
              ))}
            </div>
          ) : (
            <Empty>Pilih minimal 2 file PDF untuk digabungkan.</Empty>
          )}

          <div className="between wrap">
            <small>Nama file hasil: Gabungan_DailyHub_{day()}.pdf</small>
            <Button className="primary" disabled={busy || files.length < 2} onClick={merge}>
              <Download size={16} />
              {busy ? 'Menggabungkan…' : 'Gabungkan'}
            </Button>
          </div>
        </div>
      </Panel>
    </div>
  )
}

export function PdfSplitTool() {
  const [file, setFile] = useState<File | null>(null)
  const [pages, setPages] = useState(0)
  const [range, setRange] = useState('1')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function pick(f: File | null) {
    if (!f) return
    setError('')
    try {
      const doc = await PDFDocument.load(await f.arrayBuffer())
      const count = doc.getPageCount()
      setFile(f)
      setPages(count)
      setRange(count > 1 ? `1-${Math.min(2, count)}` : '1')
    } catch {
      setError('Gagal membaca PDF. Pastikan berkas valid dan tidak terkunci.')
    }
  }

  async function split() {
    if (!file) return
    const indices = parsePageRange(range, pages)
    if (!indices.length) {
      setError(`Masukkan rentang halaman valid antara 1 hingga ${pages}.`)
      return
    }
    setBusy(true)
    setError('')
    try {
      const src = await PDFDocument.load(await file.arrayBuffer())
      const out = await PDFDocument.create()
      const copied = await out.copyPages(src, indices)
      copied.forEach((p) => out.addPage(p))
      const bytes = await out.save({ useObjectStreams: true })
      const base = file.name.replace(/\.pdf$/i, '')
      downloadBlob(
        new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `${base}_halaman.pdf`,
      )
      toast(`${indices.length} halaman berhasil diekstrak`)
    } catch {
      setError('Gagal memisahkan halaman PDF.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title="Pisah Halaman PDF">
      <div className="stack">
        <label className="util-drop">
          <input
            type="file"
            hidden
            accept="application/pdf,.pdf"
            onChange={(e) => {
              void pick(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
          <span className="util-drop-icon" aria-hidden="true">
            <FileText size={22} />
          </span>
          <b>{file ? file.name : 'Pilih file PDF'}</b>
          <small>
            {file ? `${pages} halaman · ${formatBytes(file.size)}` : 'Diproses langsung di browser'}
          </small>
        </label>
        {file && (
          <>
            <Input
              label={`Rentang halaman (1–${pages}, contoh: 1-3, 5)`}
              value={range}
              onChange={(e) => setRange(e.target.value)}
            />
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button className="primary" disabled={busy} onClick={split}>
                <Download size={16} />
                {busy ? 'Memproses…' : 'Ekstrak & Unduh PDF'}
              </Button>
            </div>
          </>
        )}
        {error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
      </div>
    </Panel>
  )
}

export function PdfCompressTool() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<Blob | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function process(f: File | null) {
    if (!f) return
    setFile(f)
    setResult(null)
    setBusy(true)
    setError('')
    try {
      const src = await PDFDocument.load(await f.arrayBuffer())
      const out = await PDFDocument.create()
      const copied = await out.copyPages(src, src.getPageIndices())
      copied.forEach((p) => out.addPage(p))
      const bytes = await out.save({ useObjectStreams: true, addDefaultPage: false })
      setResult(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }))
    } catch {
      setError('Gagal mengoptimalkan PDF. Pastikan berkas tidak terkunci kata sandi.')
    } finally {
      setBusy(false)
    }
  }

  const savedPct =
    file && result && file.size > 0
      ? Math.max(0, Math.round(((file.size - result.size) / file.size) * 100))
      : 0

  return (
    <div className="stack">
      <label className="util-drop">
        <input
          type="file"
          hidden
          accept="application/pdf,.pdf"
          onChange={(e) => {
            void process(e.target.files?.[0] ?? null)
            e.target.value = ''
          }}
        />
        <span className="util-drop-icon" aria-hidden="true">
          <FileText size={22} />
        </span>
        <b>{file ? file.name : 'Pilih file PDF untuk dikompres'}</b>
        <small>Mengoptimalkan struktur objek & menghapus metadata berlebih langsung di browser</small>
      </label>

      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}

      {file && result && (
        <>
          <div className="util-compare">
            <Panel title="Ukuran sebelum">
              <div className="util-stat-big">{formatBytes(file.size)}</div>
              <small>File asli sebelum dioptimalkan</small>
            </Panel>
            <Panel
              title="Ukuran sesudah"
              action={
                savedPct > 0 ? <span className="pill pill-warn">Hemat {savedPct}%</span> : undefined
              }
            >
              <div className="util-stat-big accent">{formatBytes(result.size)}</div>
              <small>{busy ? 'Memproses…' : 'Siap diunduh'}</small>
            </Panel>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end' }}>
            <Button
              className="primary"
              onClick={() => downloadBlob(result, file.name.replace(/\.pdf$/i, '_kompres.pdf'))}
            >
              <Download size={16} />
              Unduh hasil
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

export function ImageToPdfTool() {
  const [images, setImages] = useState<{ id: string; file: File; url: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const urlsRef = useRef<string[]>([])
  urlsRef.current = images.map((item) => item.url)
  useEffect(() => {
    return () => {
      for (const url of urlsRef.current) URL.revokeObjectURL(url)
    }
  }, [])

  function add(list: FileList | null) {
    if (!list?.length) return
    setError('')
    const added = Array.from(list)
      .filter((f) => f.type.startsWith('image/'))
      .map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))
    setImages((prev) => [...prev, ...added])
  }

  async function buildPdf() {
    if (!images.length) return
    setBusy(true)
    setError('')
    try {
      const pdf = await PDFDocument.create()
      for (const item of images) {
        const img = new Image()
        img.src = item.url
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = img.naturalWidth
        canvas.height = img.naturalHeight
        canvas.getContext('2d')?.drawImage(img, 0, 0)
        const pngUrl = canvas.toDataURL('image/png')
        const pngBytes = await (await fetch(pngUrl)).arrayBuffer()
        const embedded = await pdf.embedPng(pngBytes)
        const page = pdf.addPage([embedded.width, embedded.height])
        page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height })
      }
      const bytes = await pdf.save()
      downloadBlob(
        new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `Gambar_DailyHub_${day()}.pdf`,
      )
      toast('PDF dari gambar berhasil dibuat')
    } catch {
      setError('Gagal membuat PDF dari gambar.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <label className="util-drop">
        <input
          type="file"
          hidden
          multiple
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            add(e.target.files)
            e.target.value = ''
          }}
        />
        <span className="util-drop-icon" aria-hidden="true">
          <ImageIcon size={22} />
        </span>
        <b>Pilih satu atau beberapa gambar (PNG, JPG, WebP)</b>
        <small>Setiap gambar menjadi satu halaman PDF · Diproses di browser</small>
      </label>

      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}

      {images.length > 0 && (
        <Panel
          title={`Gambar dipilih (${images.length})`}
          action={
            <Button className="primary" disabled={busy} onClick={buildPdf}>
              <Download size={16} />
              {busy ? 'Membuat PDF…' : 'Buat & Unduh PDF'}
            </Button>
          }
        >
          <div className="img-preview-grid">
            {images.map((item, i) => (
              <div className="img-preview-card" key={item.id}>
                <img src={item.url} alt={item.file.name} width={180} height={150} />
                <div className="between">
                  <small>
                    {i + 1}. {item.file.name}
                  </small>
                  <IconButton
                    label={'Hapus ' + item.file.name}
                    onClick={() => {
                      URL.revokeObjectURL(item.url)
                      setImages((prev) => prev.filter((x) => x.id !== item.id))
                    }}
                  >
                    <X size={14} />
                  </IconButton>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  )
}

export function PdfToImageTool() {
  const [format, setFormat] = useState<'image/png' | 'image/jpeg'>('image/png')
  const [pages, setPages] = useState<{ page: number; url: string }[]>([])
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function renderPdf(file: File | null) {
    if (!file) return
    setBusy(true)
    setError('')
    setPages([])
    setFileName(file.name.replace(/\.pdf$/i, ''))
    try {
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
      const rendered: { page: number; url: string }[] = []
      const limit = Math.min(pdf.numPages, 30)
      for (let i = 1; i <= limit; i++) {
        const page = await pdf.getPage(i)
        const viewport = page.getViewport({ scale: 1.5 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        const ctx = canvas.getContext('2d')!
        await page.render({ canvasContext: ctx, viewport, canvas }).promise
        rendered.push({ page: i, url: canvas.toDataURL(format, 0.9) })
      }
      setPages(rendered)
      if (pdf.numPages > 30) toast('Menampilkan 30 halaman pertama untuk menjaga memori browser.')
    } catch {
      setError('Gagal merender halaman PDF.')
    } finally {
      setBusy(false)
    }
  }

  const ext = format === 'image/png' ? 'png' : 'jpg'

  return (
    <div className="stack">
      <Panel title="Pengaturan ekspor">
        <div className="stack">
          <Select
            label="Format gambar"
            value={format}
            onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg')}
          >
            <option value="image/png">PNG</option>
            <option value="image/jpeg">JPG</option>
          </Select>
          <label className="util-drop">
            <input
              type="file"
              hidden
              accept="application/pdf,.pdf"
              onChange={(e) => {
                void renderPdf(e.target.files?.[0] ?? null)
                e.target.value = ''
              }}
            />
            <span className="util-drop-icon" aria-hidden="true">
              <FileText size={22} />
            </span>
            <b>{busy ? 'Merender halaman PDF…' : 'Pilih file PDF untuk diubah ke gambar'}</b>
            <small>Ekspor halaman PDF ke PNG atau JPG langsung di browser</small>
          </label>
        </div>
      </Panel>

      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}

      {pages.length > 0 && (
        <Panel title={`Halaman (${pages.length})`}>
          <div className="img-preview-grid">
            {pages.map((p) => (
              <div className="img-preview-card" key={p.page}>
                <img src={p.url} alt={`Halaman ${p.page}`} width={180} height={150} />
                <div className="between">
                  <small>Halaman {p.page}</small>
                  <Button onClick={() => downloadDataUrl(p.url, `${fileName}_hal${p.page}.${ext}`)}>
                    <Download size={14} />
                    Unduh
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  )
}
