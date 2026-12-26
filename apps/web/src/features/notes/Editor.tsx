import { CheckOrder } from './CheckOrder'
import { Extras } from '../../components/ui/Extras'
import { Suggest } from '../../components/ui/Combo'
import { Folder, Tag, Archive } from 'lucide-react'
import './notes.css'
import { useState, useEffect, useRef } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { TaskList, TaskItem } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import {
  Heading2,
  Bold,
  Italic,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  Code,
  Table,
  Link2,
  Undo2,
  Redo2,
  Trash2,
} from 'lucide-react'
import { type Item, uid, organization, link } from '@dailyhub/shared/domain/schema'
import { commit, open, erase, sanitize, toast, useLedger } from '../../data/store'
import { csvList, fmt } from '@dailyhub/shared/i18n'
import { Button, Check, Input, Modal, IconButton } from '../../components/ui/kit'
const templates: Record<string, string> = {
  Rapat:
    '<h2>Agenda</h2><ul><li>Tujuan rapat</li></ul><h2>Keputusan</h2><p></p><h2>Tindak lanjut</h2><p></p>',
  'Rencana mingguan':
    '<h2>Prioritas minggu ini</h2><ol><li></li></ol><h2>Senin – Jumat</h2><p></p><h2>Akhir pekan</h2><p></p>',
  'Jurnal harian':
    '<h2>' +
    fmt(new Date(), 'EEEE, d MMMM yyyy') +
    '</h2><p>Apa yang membuatku bersyukur?</p><p></p><p>Apa yang ingin kuperbaiki besok?</p>',
  'Daftar belanja':
    '<ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>Sayuran</p></li><li data-type="taskItem" data-checked="false"><p>Buah</p></li></ul>',
}
export default function Editor({ row }: { row?: Item<'note'> }) {
  const { data } = useLedger()
  const [note, set] = useState<Item<'note'>>(
    () => row ?? { ...organization(), kind: 'note', name: '', html: '', id: uid() },
  )
  const [failed, setFailed] = useState(false)
  const [tags, tag] = useState(note.tags.join(', ')),
    [saved, status] = useState(true)
  const editing = useRef(true)
  const pending = useRef<Item<'note'> | undefined>(undefined)
  function change(p: Partial<Item<'note'>>) {
    const next = { ...(pending.current ?? note), ...p, updated: Date.now() }
    setFailed(false)
    pending.current = next
    set(next)
    status(false)
  }
  async function save() {
    const draft = pending.current
    if (!draft) return true
    const clean = { ...draft, name: draft.name.trim() || 'Tanpa judul', html: sanitize(draft.html) }
    try {
      await commit([clean], [], '')
      if (pending.current === draft) {
        pending.current = undefined
        if (editing.current) status(true)
      }
      return true
    } catch (error) {
      if (editing.current) setFailed(true)
      toast(error instanceof Error ? error.message : 'Periksa koneksi, judul dan tag.')
      return false
    }
  }
  useEffect(() => {
    if (saved) return
    const timer = setTimeout(() => void save(), 550)
    const flush = () => {
      if (document.hidden) void save()
    }
    const preventLoss = (event: BeforeUnloadEvent) => {
      if (pending.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', preventLoss)
    document.addEventListener('visibilitychange', flush)
    return () => {
      window.removeEventListener('beforeunload', preventLoss)
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', flush)
    }
  }, [note, saved])
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false, protocols: ['https', 'http'] } }),
      TaskList,
      TaskItem,
      TableKit,
    ],
    content: sanitize(note.html),
    editorProps: { attributes: { 'aria-label': 'Isi catatan', role: 'textbox' } },
    onUpdate: ({ editor }) => change({ html: editor.getHTML() }),
  })
  useEffect(() => {
    editing.current = true
    return () => {
      editing.current = false
      if (pending.current) void save()
    }
  }, [])
  async function close() {
    if (await save()) open()
  }
  if (!editor) return null
  const action = () => editor.chain().focus()
  const tools: [string, typeof Bold, () => void][] = [
    ['Judul', Heading2, () => action().toggleHeading({ level: 2 }).run()],
    ['Tebal', Bold, () => action().toggleBold().run()],
    ['Miring', Italic, () => action().toggleItalic().run()],
    ['Daftar', List, () => action().toggleBulletList().run()],
    ['Nomor', ListOrdered, () => action().toggleOrderedList().run()],
    ['Checklist', ListChecks, () => action().toggleTaskList().run()],
    ['Kutipan', Quote, () => action().toggleBlockquote().run()],
    ['Kode', Code, () => action().toggleCodeBlock().run()],
    ['Tabel', Table, () => action().insertTable({ rows: 3, cols: 3 }).run()],
    [
      'Tautan',
      Link2,
      () => {
        const href = prompt('Alamat tautan HTTPS')
        if (href === null) return
        if (!href) action().unsetLink().run()
        else if (link.safeParse(href).success) {
          if (editor.state.selection.empty)
            action()
              .insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] })
              .run()
          else action().setLink({ href }).run()
        } else toast('Alamat tidak valid')
      },
    ],
    ['Urungkan', Undo2, () => action().undo().run()],
    ['Ulangi', Redo2, () => action().redo().run()],
  ]
  return (
    <Modal title={row ? 'Catatan' : 'Catatan baru'} wide onClose={close}>
      <div className="stack">
        <Input
          label="Judul catatan"
          maxLength={200}
          value={note.name}
          onChange={(e) => change({ name: e.target.value })}
        />
        {!row && (
          <div className="editor-templates">
            <small>Templat:</small>
            {Object.entries(templates).map(([name, html]) => (
              <Button
                key={name}
                onClick={() => {
                  if (!editor.isEmpty && !confirm('Ganti isi dengan templat?')) return
                  editor.commands.setContent(html)
                  change({ name: note.name || name, html: editor.getHTML() })
                }}
              >
                {name}
              </Button>
            ))}
          </div>
        )}
        <div className="editor">
          <div className="row wrap editor-toolbar">
            {tools.map(([name, I, fn]) => (
              <IconButton key={name} label={name} onClick={fn}>
                <I size={16} />
              </IconButton>
            ))}
          </div>
          <EditorContent editor={editor} />
          <CheckOrder editor={editor} />
        </div>
        <Extras
          fields={[
            [
              'Folder catatan',
              Folder,
              <Suggest label="Folder" value={note.folder} onPick={(folder) => change({ folder })} />,
              !!note.folder,
            ],
            [
              'Tag catatan',
              Tag,
              <Suggest
                label="Tag"
                value={tags}
                tags
                onPick={(v) => {
                  tag(v)
                  change({ tags: csvList(v) })
                }}
              />,
              !!tags,
            ],
            [
              'Sematan dan arsip',
              Archive,
              <>
                <Check
                  label="Sematkan"
                  checked={note.pin}
                  onChange={(e) => change({ pin: e.target.checked })}
                />
                <Check
                  label="Arsip"
                  checked={note.archived}
                  onChange={(e) => change({ archived: e.target.checked })}
                />
              </>,
              note.pin || note.archived,
            ],
          ]}
        />
        <div className="between">
          {row && (
            <IconButton
              label="Hapus"
              onClick={async () => {
                if (await save()) await erase(note, data)
              }}
            >
              <Trash2 />
            </IconButton>
          )}
          <small role="status">
            {saved
              ? 'Tersimpan otomatis'
              : failed
                ? 'Gagal tersimpan. Pilih Selesai untuk mencoba lagi.'
                : 'Menyimpan…'}
          </small>
          <Button className="primary" onClick={close}>
            Selesai
          </Button>
        </div>
      </div>
    </Modal>
  )
}
