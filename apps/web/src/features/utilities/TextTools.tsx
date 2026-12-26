import { useState } from 'react'
import { Copy, Plus, Trash2 } from 'lucide-react'
import {
  Button,
  Empty,
  IconButton,
  Input,
  Modal,
  Panel,
  Select,
  TextArea,
} from '../../components/ui/kit'
import { toast } from '../../data/store'
import { convertCase, textStats } from './helpers'

type Snippet = { id: string; name: string; category: string; body: string }
const STORAGE_KEY = 'dh-snippets'

function loadSnippets(): Snippet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Snippet[]) : []
  } catch {
    return []
  }
}

function saveSnippets(list: Snippet[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export function SnippetTextTool() {
  const [snippets, setSnippets] = useState<Snippet[]>(loadSnippets)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Umum')
  const [body, setBody] = useState('')
  const [text, setText] = useState('')

  const stats = textStats(text)

  async function copy(value: string, msg: string) {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      toast(msg)
    } catch {
      toast('Gagal menyalin ke papan klip.')
    }
  }

  function addSnippet(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !body.trim()) return
    const next = [
      { id: crypto.randomUUID(), name: name.trim(), category, body: body.trim() },
      ...snippets,
    ]
    setSnippets(next)
    saveSnippets(next)
    setName('')
    setBody('')
    setAdding(false)
    toast('Snippet disimpan')
  }

  function removeSnippet(id: string) {
    const next = snippets.filter((s) => s.id !== id)
    setSnippets(next)
    saveSnippets(next)
    toast('Snippet dihapus')
  }

  return (
    <>
      <div className="util-text-layout">
        <Panel
          title="Snippet Tersimpan"
          action={
            <Button className="primary" onClick={() => setAdding(true)}>
              <Plus size={16} />
              Baru
            </Button>
          }
        >
          <div className="stack">
            {snippets.length ? (
              snippets.map((s) => (
                <div key={s.id} className="snippet-card">
                  <div className="between">
                    <span className="row">
                      <b>{s.name}</b>
                      <span className="pill">{s.category}</span>
                    </span>
                    <div className="row">
                      <Button onClick={() => copy(s.body, 'Snippet disalin')}>
                        <Copy size={14} />
                        Salin
                      </Button>
                      <IconButton
                        label={'Hapus ' + s.name}
                        className="danger icon"
                        onClick={() => removeSnippet(s.id)}
                      >
                        <Trash2 size={15} />
                      </IconButton>
                    </div>
                  </div>
                  <p>{s.body}</p>
                </div>
              ))
            ) : (
              <Empty
                action={
                  <button className="text-action" onClick={() => setAdding(true)}>
                    Tambah snippet pertama
                  </button>
                }
              >
                Belum ada snippet tersimpan di perangkat ini.
              </Empty>
            )}
          </div>
        </Panel>

        <Panel
          title="Penghitung Kata & Ubah Huruf"
          action={
            <Button disabled={!text} onClick={() => copy(text, 'Teks disalin')}>
              <Copy size={15} />
              Salin teks
            </Button>
          }
        >
          <div className="stack">
            <textarea
              aria-label="Teks untuk dihitung atau diubah"
              rows={7}
              placeholder="Ketik atau tempel teks di sini…"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="text-metrics">
              <div className="text-metric">
                <b>{stats.words}</b>
                <small>Kata</small>
              </div>
              <div className="text-metric">
                <b>{stats.chars}</b>
                <small>Karakter</small>
              </div>
              <div className="text-metric">
                <b>{stats.sentences}</b>
                <small>Kalimat</small>
              </div>
              <div className="text-metric">
                <b>{stats.paragraphs}</b>
                <small>Paragraf</small>
              </div>
            </div>
            <div className="case-bar">
              <small>Ubah format:</small>
              <Button disabled={!text} onClick={() => setText(convertCase(text, 'upper'))}>
                HURUF BESAR
              </Button>
              <Button disabled={!text} onClick={() => setText(convertCase(text, 'lower'))}>
                huruf kecil
              </Button>
              <Button disabled={!text} onClick={() => setText(convertCase(text, 'title'))}>
                Huruf Judul
              </Button>
              <Button disabled={!text} onClick={() => setText(convertCase(text, 'sentence'))}>
                Huruf kalimat
              </Button>
            </div>
          </div>
        </Panel>
      </div>

      {adding && (
        <Modal title="Tambah snippet" onClose={() => setAdding(false)}>
          <form className="stack" onSubmit={addSnippet}>
            <Input
              label="Nama snippet"
              required
              maxLength={120}
              placeholder="Contoh: Template Balasan Invoice"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Select
              label="Kategori"
              value={category}
              options={['Umum', 'Pekerjaan', 'Keuangan', 'Pribadi']}
              onChange={(e) => setCategory(e.target.value)}
            />
            <TextArea
              label="Isi teks"
              required
              rows={5}
              placeholder="Tulis teks template di sini…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Button onClick={() => setAdding(false)}>Batal</Button>
              <Button className="primary" type="submit" disabled={!name.trim() || !body.trim()}>
                Simpan
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
