import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CaseSensitive,
  ClipboardList,
  Crop,
  FileDown,
  FileImage,
  FilePlus2,
  Hash,
  ImageDown,
  KeyRound,
  Pipette,
  QrCode,
  RefreshCw,
  Scissors,
  type LucideIcon,
} from 'lucide-react'
import { Empty, PageTitle } from '../../components/ui/kit'
import { ImageToPdfTool, PdfCompressTool, PdfMergeTool, PdfSplitTool, PdfToImageTool } from './PdfTools'
import { ImageCompressTool, ImageConvertTool, ImageResizeTool } from './ImageTools'
import { SnippetTextTool } from './TextTools'
import { ColorPickerModal, PasswordTool, QrModal } from './OtherTools'
import './utilities.css'

type ToolSpec = {
  id: string
  group: 'PDF' | 'Gambar' | 'Teks' | 'Lainnya'
  name: string
  desc: string
  icon: LucideIcon
  tone?: 'sky' | 'lime' | 'navy'
  route?: string
  modal?: 'qr' | 'color'
}

const TOOLS: ToolSpec[] = [
  {
    id: 'gabung-pdf',
    group: 'PDF',
    name: 'Gabung',
    desc: 'Satukan file PDF',
    icon: FilePlus2,
    route: 'gabung-pdf',
  },
  {
    id: 'pisah-pdf',
    group: 'PDF',
    name: 'Pisah',
    desc: 'Ambil halaman',
    icon: Scissors,
    route: 'pisah-pdf',
  },
  {
    id: 'kompres-pdf',
    group: 'PDF',
    name: 'Kompres',
    desc: 'Perkecil ukuran',
    icon: FileDown,
    route: 'kompres-pdf',
  },
  {
    id: 'gambar-ke-pdf',
    group: 'PDF',
    name: 'Gambar ke PDF',
    desc: 'Ubah foto ke PDF',
    icon: FileImage,
    route: 'gambar-ke-pdf',
  },
  {
    id: 'pdf-ke-gambar',
    group: 'PDF',
    name: 'PDF ke Gambar',
    desc: 'Ekspor PNG/JPG',
    icon: FileImage,
    route: 'pdf-ke-gambar',
  },

  {
    id: 'kompres-gambar',
    group: 'Gambar',
    name: 'Kompres',
    desc: 'Kurangi ukuran JPG/PNG/WebP',
    icon: ImageDown,
    tone: 'sky',
    route: 'kompres-gambar',
  },
  {
    id: 'resize-crop',
    group: 'Gambar',
    name: 'Resize/Crop',
    desc: 'Ubah dimensi dan potong',
    icon: Crop,
    route: 'resize-crop',
  },
  {
    id: 'ubah-format',
    group: 'Gambar',
    name: 'Ubah format',
    desc: 'Konversi PNG, JPG, WebP',
    icon: RefreshCw,
    route: 'ubah-format',
  },

  {
    id: 'snippet',
    group: 'Teks',
    name: 'Snippet',
    desc: 'Simpan dan salin teks cepat',
    icon: ClipboardList,
    tone: 'lime',
    route: 'snippet-teks',
  },
  {
    id: 'penghitung-kata',
    group: 'Teks',
    name: 'Penghitung kata',
    desc: 'Kata, karakter, paragraf',
    icon: Hash,
    route: 'snippet-teks',
  },
  {
    id: 'ubah-huruf',
    group: 'Teks',
    name: 'Ubah huruf',
    desc: 'Besar, kecil, judul',
    icon: CaseSensitive,
    route: 'snippet-teks',
  },

  {
    id: 'qr-code',
    group: 'Lainnya',
    name: 'QR Code',
    desc: 'Buat kode QR tautan/teks',
    icon: QrCode,
    modal: 'qr',
  },
  {
    id: 'color-picker',
    group: 'Lainnya',
    name: 'Color Picker',
    desc: 'Salin kode HEX & RGB',
    icon: Pipette,
    modal: 'color',
  },
  {
    id: 'password-generator',
    group: 'Lainnya',
    name: 'Password Generator',
    desc: 'Kata sandi acak & aman',
    icon: KeyRound,
    tone: 'navy',
    route: 'password-generator',
  },
]

const SUBPAGES: Record<string, { title: string; desc: string; render: () => React.ReactNode }> = {
  'gabung-pdf': {
    title: 'Gabung PDF',
    desc: 'Atur urutan file sebelum digabungkan menjadi satu dokumen PDF',
    render: () => <PdfMergeTool />,
  },
  'pisah-pdf': {
    title: 'Pisah PDF',
    desc: 'Ambil halaman tertentu dari berkas PDF langsung di browser',
    render: () => <PdfSplitTool />,
  },
  'kompres-pdf': {
    title: 'Kompres PDF',
    desc: 'Optimalkan ukuran dokumen PDF langsung di browser',
    render: () => <PdfCompressTool />,
  },
  'gambar-ke-pdf': {
    title: 'Gambar ke PDF',
    desc: 'Gabungkan beberapa foto PNG, JPG, atau WebP menjadi satu file PDF',
    render: () => <ImageToPdfTool />,
  },
  'pdf-ke-gambar': {
    title: 'PDF ke Gambar',
    desc: 'Ekspor halaman PDF menjadi gambar PNG atau JPG',
    render: () => <PdfToImageTool />,
  },
  'kompres-gambar': {
    title: 'Kompres Gambar',
    desc: 'Perkecil ukuran gambar JPG, PNG, atau WebP dengan tetap menjaga ketajaman',
    render: () => <ImageCompressTool />,
  },
  'resize-crop': {
    title: 'Resize & Crop Gambar',
    desc: 'Ubah dimensi gambar atau potong persegi langsung di browser',
    render: () => <ImageResizeTool />,
  },
  'ubah-format': {
    title: 'Ubah Format Gambar',
    desc: 'Konversi gambar antar format PNG, JPG, dan WebP',
    render: () => <ImageConvertTool />,
  },
  'snippet-teks': {
    title: 'Snippet & Teks',
    desc: 'Kelola potongan teks cepat, hitung jumlah kata, dan ubah format huruf',
    render: () => <SnippetTextTool />,
  },
  'password-generator': {
    title: 'Password Generator',
    desc: 'Buat kata sandi acak yang kuat langsung di perangkat Anda',
    render: () => <PasswordTool />,
  },
}

const GROUPS = ['PDF', 'Gambar', 'Teks', 'Lainnya'] as const

export default function Utilities() {
  const { tool } = useParams()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState<'qr' | 'color' | null>(null)

  if (tool && Object.hasOwn(SUBPAGES, tool)) {
    const page = SUBPAGES[tool]
    return (
      <>
        <Link className="util-back" to="/utilities">
          <ArrowLeft size={15} />
          Quick Utilities
        </Link>
        <PageTitle title={page.title} detail={page.desc}>
          {null}
        </PageTitle>
        {page.render()}
      </>
    )
  }

  const q = query.trim().toLowerCase()
  const filtered = q
    ? TOOLS.filter((item) => `${item.name} ${item.desc} ${item.group}`.toLowerCase().includes(q))
    : TOOLS

  return (
    <>
      <PageTitle
        title="Quick Utilities"
        detail="14 alat bantu cepat untuk PDF, gambar, teks, dan utilitas harian"
      >
        <input
          className="util-head-search"
          type="search"
          aria-label="Cari alat bantu"
          placeholder="Cari alat bantu…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </PageTitle>

      <div className="stack space">
        {GROUPS.map((group) => {
          const items = filtered.filter((x) => x.group === group)
          if (!items.length) return null
          return (
            <section className="util-section" key={group}>
              <div className="util-section-head">
                <h2>{group}</h2>
                <span className="pill">{items.length}</span>
              </div>
              <div className={'util-grid' + (group !== 'PDF' ? ' util-grid-3' : '')}>
                {items.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="util-card"
                      onClick={() => {
                        if (item.modal) setModal(item.modal)
                        else if (item.route) void navigate('/utilities/' + item.route)
                      }}
                    >
                      <span
                        className={'util-card-icon' + (item.tone ? ' tone-' + item.tone : '')}
                        aria-hidden="true"
                      >
                        <Icon size={20} />
                      </span>
                      <span className="util-card-body">
                        <b>{item.name}</b>
                        <small>{item.desc}</small>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}

        {!filtered.length && (
          <Empty
            action={
              <button className="text-action" onClick={() => setQuery('')}>
                Reset pencarian
              </button>
            }
          >
            Tidak ada alat bantu yang cocok dengan &ldquo;{query}&rdquo;.
          </Empty>
        )}
      </div>

      {modal === 'qr' && <QrModal onClose={() => setModal(null)} />}
      {modal === 'color' && <ColorPickerModal onClose={() => setModal(null)} />}
    </>
  )
}
