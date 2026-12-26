import type { Editor } from '@tiptap/react'
import { useState, useEffect } from 'react'
import { SortArea, SortList, shift } from '../../components/ui/Sortable'
import { Button } from '../../components/ui/kit'
import { ListOrdered } from 'lucide-react'
export function CheckOrder({ editor }: { editor: Editor }) {
  const [editing, set] = useState(false)
  const [moved, mark] = useState(0)
  const lists: { pos: number; items: { id: string; name: string; index: number; done: boolean }[] }[] =
    []
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name !== 'taskList' || node.childCount < 2) return
    const items = Array.from({ length: node.childCount }, (_, index) => {
      const task = node.child(index)
      return {
        id: String(index),
        index,
        name: task.textContent || 'Butir ' + (index + 1),
        done: !!task.attrs.checked,
      }
    })
    lists.push({ pos, items })
  })
  useEffect(() => {
    if (!moved) return
    const reset = () => mark(0)
    const timer = setTimeout(reset, 4200)
    editor.on('update', reset)
    return () => {
      clearTimeout(timer)
      editor.off('update', reset)
    }
  }, [editor, moved])
  if (!lists.length) return null
  return (
    <div className="check-order">
      <Button aria-expanded={editing} onClick={() => set(!editing)}>
        <ListOrdered size={16} />
        {editing ? 'Tutup pengurutan' : 'Susun daftar periksa'}
      </Button>
      {editing &&
        lists.map(({ items, pos }) => (
          <SortArea
            key={pos}
            onMove={(target) => {
              const current = editor.state.doc.nodeAt(pos)
              if (current?.type.name !== 'taskList' || current.childCount !== items.length) return
              const nodes = shift(items, target).map((x) => current.child(x.index))
              const tr = editor.state.tr.replaceWith(pos + 1, pos + current.nodeSize - 1, nodes)
              editor.view.dispatch(tr)
              mark(Date.now())
            }}
          >
            <SortList items={items} className="check-group">
              {(item) => <span className={item.done ? 'line-through short' : 'short'}>{item.name}</span>}
            </SortList>
          </SortArea>
        ))}
      {moved > 0 && (
        <div role="status" className="toast">
          Dipindahkan
          <button type="button" className="undo" onClick={() => editor.commands.undo()}>
            Urungkan
          </button>
        </div>
      )}
    </div>
  )
}
