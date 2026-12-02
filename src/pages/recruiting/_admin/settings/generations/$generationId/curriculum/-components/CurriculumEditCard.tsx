import { TextButton } from "@umc-product/react"

import { cn } from "@/utils/cn"

import { CURRICULUM_CARD } from "./CurriculumCard"
import { CurriculumMeta, formatOrder } from "./CurriculumMeta"
import { type Curriculum } from "./curriculumTypes"
import { DragHandleButton, type DragHandleProps } from "./SortableList"

export const CURRICULUM_TITLE_PLACEHOLDER = "커리큘럼 이름을 입력해 주세요."

interface CurriculumEditCardProps {
  order: number
  curriculum: Curriculum
  handle: DragHandleProps
  onTitleChange: (title: string) => void
  onDelete: () => void
  onOpenWorkbooks: () => void
}

export function CurriculumEditCard({
  order,
  curriculum,
  handle,
  onTitleChange,
  onDelete,
  onOpenWorkbooks,
}: CurriculumEditCardProps) {
  const name = curriculum.title || `${formatOrder(order)}번 커리큘럼`

  return (
    <article
      className={cn(CURRICULUM_CARD, "group hover:border-teal-grey-300")}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-1 px-1.5">
            <span className="w-[30px] shrink-0 text-teal-600 text-title-2-semibold">
              {formatOrder(order)}
            </span>
            <input
              aria-label={`${formatOrder(order)}번 커리큘럼 이름`}
              className="min-w-0 flex-1 border-transparent border-b bg-transparent text-teal-grey-900 text-title-2-semibold outline-none placeholder:text-teal-grey-400 focus:border-teal-300 group-hover:text-teal-800"
              onChange={(event) => onTitleChange(event.target.value)}
              placeholder={CURRICULUM_TITLE_PLACEHOLDER}
              value={curriculum.title}
            />
          </div>
          <button
            className="self-start rounded-md pl-11 hover:underline"
            data-workbook-trigger={curriculum.id}
            onClick={onOpenWorkbooks}
            type="button"
          >
            <span className="sr-only">{`${name} 워크북 편집, `}</span>
            <CurriculumMeta curriculum={curriculum} />
          </button>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <TextButton
            aria-label={`${name} 삭제`}
            color="neutral"
            onClick={onDelete}
            size="md"
          >
            삭제
          </TextButton>
          <DragHandleButton handle={handle} label={`${name} 순서 바꾸기`} />
        </div>
      </div>
    </article>
  )
}
