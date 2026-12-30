import { useState, type ReactNode } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  useDroppable,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core'
import {
  useSortable,
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { GripVertical } from 'lucide-react'
import type { Row } from '@dailyhub/shared/domain/schema'
import { moveRows } from '../../data/store'
export { arrayMove }
export type Target = { from: string; to: string; group: string; end: boolean }
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args)
  const hovered = hits.find((x) => !x.data?.droppableContainer.data.current?.lane)
  if (hovered) return [hovered]
  if (hits.length) return hits
  if (args.pointerCoordinates) return []
  const near = closestCenter(args)
  return near.filter(
    (x) =>
      !x.data?.droppableContainer.data.current?.lane || x.data.droppableContainer.data.current.empty,
  )
}
const help =
  'Tekan spasi untuk mengambil. Gunakan panah untuk memindahkan, spasi untuk meletakkan atau Escape untuk membatalkan.'
const gridKeyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
  const direct = sortableKeyboardCoordinates(event, args)
  if (direct) return direct
  const fallback =
    event.code === 'ArrowDown' ? 'ArrowRight' : event.code === 'ArrowUp' ? 'ArrowLeft' : ''
  if (!fallback) return undefined
  return sortableKeyboardCoordinates(
    new KeyboardEvent(event.type, { code: fallback, key: fallback }),
    args,
  )
}
export function SortArea({ children, onMove }: { children: ReactNode; onMove: (t: Target) => void }) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 7 } }),
    useSensor(KeyboardSensor, { coordinateGetter: gridKeyboardCoordinates }),
  )
  const [title, set] = useState('')
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      accessibility={{
        screenReaderInstructions: { draggable: help },
        announcements: {
          onDragStart: ({ active }) => 'Mengangkat ' + active.data.current?.title,
          onDragOver: ({ over }) => (over ? 'Tujuan ' + over.data.current?.title : 'Di luar daftar'),
          onDragEnd: ({ over }) => (over ? 'Diletakkan di ' + over.data.current?.title : 'Dibatalkan'),
          onDragCancel: () => 'Dibatalkan',
        },
      }}
      onDragStart={({ active }) => set(String(active.data.current?.title))}
      onDragCancel={() => set('')}
      onDragEnd={({ active, over }) => {
        set('')
        if (!over || over.id === active.id) return
        onMove({
          from: String(active.id),
          to: String(over.id),
          group: String(over.data.current?.group ?? ''),
          end: Boolean(over.data.current?.lane),
        })
      }}
    >
      {children}
      <DragOverlay dropAnimation={null} zIndex={1000}>
        {title ? (
          <div className="drag-copy" aria-hidden="true">
            <GripVertical />
            <b>{title}</b>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
type Entry = { id: string; name: string }
function SortItem({
  item,
  group,
  styleClass,
  showHandle = true,
  children,
}: {
  item: Entry
  group: string
  styleClass: string
  showHandle?: boolean
  children: ReactNode
}) {
  const {
    setNodeRef,
    setActivatorNodeRef,
    listeners,
    attributes,
    isDragging,
    transform,
    transition,
    isOver,
  } = useSortable({
    id: item.id,
    data: { group, title: item.name },
    transition: { duration: 160, easing: 'var(--curve)' },
  })
  return (
    <div
      ref={setNodeRef}
      className={'sort-item ' + styleClass}
      data-lifted={isDragging || undefined}
      data-slot={(isOver && !isDragging) || undefined}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      {showHandle && (
        <button
          type="button"
          className={'handle ' + (styleClass.includes('widget') ? 'grip' : 'sort-grip')}
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={'Pindah ' + item.name}
          title="Seret atau tekan spasi untuk memindahkan"
        >
          <GripVertical size={16} />
        </button>
      )}
      {children}
    </div>
  )
}
export function SortList<T extends Entry>({
  items,
  group = '',
  className = '',
  title,
  children,
  styleClass = () => '',
  showHandle = true,
  heading,
}: {
  items: readonly T[]
  group?: string
  title?: string
  className?: string
  heading?: ReactNode
  styleClass?: (x: T) => string
  showHandle?: boolean
  children: (x: T) => ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'lane:' + group,
    disabled: !group,
    data: { group, lane: true, empty: !items.length, title: title ?? group },
  })
  return (
    <SortableContext items={items.map((x) => x.id)} strategy={rectSortingStrategy}>
      <div
        ref={setNodeRef}
        className={className + (isOver ? ' over' : '')}
        data-status={group || undefined}
      >
        {heading}
        {items.map((item) => (
          <SortItem
            key={item.id}
            item={item}
            group={group}
            styleClass={styleClass(item)}
            showHandle={showHandle}
          >
            {children(item)}
          </SortItem>
        ))}
      </div>
    </SortableContext>
  )
}
export function shift<T extends Entry>(items: readonly T[], { from, to }: Target) {
  const a = items.findIndex((x) => x.id === from),
    b = items.findIndex((x) => x.id === to)
  return a < 0 || b < 0 ? [...items] : arrayMove([...items], a, b)
}
export function rank<T extends Row>(items: T[]) {
  const changed = items.flatMap((r, i) => (r.position === i ? [] : [{ ...r, position: i }]))
  if (changed.length) void moveRows(changed)
}
export function Ordered<T extends Row>({
  items,
  children,
  className = '',
}: {
  items: readonly T[]
  children: (item: T) => ReactNode
  className?: string
}) {
  return (
    <SortArea onMove={(target) => rank(shift(items, target))}>
      <SortList items={items} className={className}>
        {children}
      </SortList>
    </SortArea>
  )
}
