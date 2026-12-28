import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { MenuIcon } from "@umc-product/icons"
import { type ButtonHTMLAttributes, type ReactNode, type Ref } from "react"

import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion"
import { cn } from "@/utils/cn"

const SCREEN_READER_INSTRUCTIONS =
  "순서를 바꾸려면 스페이스바를 누른 뒤 위아래 방향키로 옮기고, 스페이스바를 다시 눌러 놓으세요. 취소하려면 Esc 키를 누르세요."

export type DragHandleProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  ref: Ref<HTMLButtonElement>
}

interface SortableListProps<T extends { id: string }> {
  items: readonly T[]
  onReorder: (items: T[]) => void
  renderItem: (item: T, index: number, handle: DragHandleProps) => ReactNode
  className?: string
}

export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  renderItem,
  className,
}: SortableListProps<T>) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  )
  const positionOf = (id: string | number) =>
    items.findIndex((item) => item.id === id) + 1

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    onReorder(
      arrayMove([...items], positionOf(active.id) - 1, positionOf(over.id) - 1),
    )
  }

  return (
    <DndContext
      accessibility={{
        screenReaderInstructions: { draggable: SCREEN_READER_INSTRUCTIONS },
        announcements: {
          onDragStart: ({ active }) =>
            `${positionOf(active.id)}번째 항목을 들었어요.`,
          onDragOver: ({ over }) =>
            over ? `${positionOf(over.id)}번째 자리로 옮겼어요.` : undefined,
          onDragEnd: ({ over }) =>
            over ? `${positionOf(over.id)}번째 자리에 놓았어요.` : undefined,
          onDragCancel: () => "순서 바꾸기를 취소했어요.",
        },
      }}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      sensors={sensors}
    >
      <SortableContext
        items={items.map((item) => item.id)}
        strategy={verticalListSortingStrategy}
      >
        <ol className={className}>
          {items.map((item, index) => (
            <SortableItem id={item.id} key={item.id}>
              {(handle) => renderItem(item, index, handle)}
            </SortableItem>
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  )
}

interface SortableItemProps {
  id: string
  children: (handle: DragHandleProps) => ReactNode
}

function SortableItem({ id, children }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id,
    transition: usePrefersReducedMotion() ? null : undefined,
  })

  return (
    <li
      className={cn("relative", isDragging && "z-10")}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      {children({ ...attributes, ...listeners, ref: setActivatorNodeRef })}
    </li>
  )
}

interface DragHandleButtonProps {
  label: string
  handle: DragHandleProps
}

export function DragHandleButton({ label, handle }: DragHandleButtonProps) {
  return (
    <button
      {...handle}
      aria-label={label}
      className="flex size-[30px] shrink-0 cursor-grab touch-none items-center justify-center rounded-[10px] text-teal-grey-700 hover:bg-teal-grey-50 active:cursor-grabbing"
      type="button"
    >
      <MenuIcon aria-hidden="true" size={24} />
    </button>
  )
}
