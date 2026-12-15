import { useDraggable } from "@dnd-kit/core"
import { DraggableChip, type DraggableChipColor } from "@umc-product/react"

import { type ChapterSchool } from "@/api/chapter.types"
import { cn } from "@/utils/cn"

export interface SchoolDragData {
  schoolId: string
  schoolName: string
  sourceChapterKey: string | null
}

interface SchoolChipProps {
  dragId: string
  school: ChapterSchool
  color: DraggableChipColor
  canEdit: boolean
  // 저장 중에는 드래그를 막는다
  disabled?: boolean
  sourceChapterKey: string | null
}

// 읽기 전용(canEdit=false)에서는 드래그 속성과 키보드 안내가 붙지 않도록 분리한다
export function SchoolChip({
  dragId,
  school,
  color,
  canEdit,
  disabled = false,
  sourceChapterKey,
}: SchoolChipProps) {
  if (!canEdit) {
    return (
      <DraggableChip
        className="[&_.umc-draggable-chip__handle]:cursor-default"
        color={color}
        variant="weak"
      >
        {school.schoolName}
      </DraggableChip>
    )
  }

  return (
    <DraggableSchoolChip
      color={color}
      disabled={disabled}
      dragId={dragId}
      school={school}
      sourceChapterKey={sourceChapterKey}
    />
  )
}

interface DraggableSchoolChipProps {
  dragId: string
  school: ChapterSchool
  color: DraggableChipColor
  disabled: boolean
  sourceChapterKey: string | null
}

function DraggableSchoolChip({
  dragId,
  school,
  color,
  disabled,
  sourceChapterKey,
}: DraggableSchoolChipProps) {
  const data: SchoolDragData = {
    schoolId: school.schoolId,
    schoolName: school.schoolName,
    sourceChapterKey,
  }
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: dragId,
    data,
    disabled,
  })

  return (
    <DraggableChip
      {...attributes}
      {...listeners}
      className={cn(
        "cursor-grab touch-none select-none active:cursor-grabbing",
        // Figma 1705:348947 드래그 중 원래 자리 칩은 흐리게 표시
        isDragging && "opacity-40",
      )}
      color={color}
      ref={setNodeRef}
      variant="weak"
    >
      {school.schoolName}
    </DraggableChip>
  )
}

interface SchoolChipOverlayProps {
  schoolName: string
}

// Figma 1705:348947 드래그 중 포인터를 따라오는 칩: brand weak 색
export function SchoolChipOverlay({ schoolName }: SchoolChipOverlayProps) {
  return (
    <DraggableChip
      className="cursor-grabbing shadow-drop-neutral-2"
      color="brand"
      variant="weak"
    >
      {schoolName}
    </DraggableChip>
  )
}
