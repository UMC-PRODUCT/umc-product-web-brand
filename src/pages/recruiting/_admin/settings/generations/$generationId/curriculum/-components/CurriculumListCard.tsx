import {
  DragHandleButton,
  type DragHandleProps,
} from "@/components/recruiting/SortableList"
import { cn } from "@/utils/cn"

import { CURRICULUM_CARD } from "./CurriculumCard"
import { CurriculumMeta, formatOrder } from "./CurriculumMeta"
import { type Curriculum } from "./curriculumTypes"

export const CURRICULUM_TITLE_PLACEHOLDER = "커리큘럼 이름을 입력해 주세요."

interface CurriculumListCardProps {
  order: number
  curriculum: Curriculum
  handle: DragHandleProps
  invalid: boolean
  onOpen: () => void
}

export function CurriculumListCard({
  order,
  curriculum,
  handle,
  invalid,
  onOpen,
}: CurriculumListCardProps) {
  const name = curriculum.title || `${formatOrder(order)}번 커리큘럼`

  return (
    <article
      className={cn(
        CURRICULUM_CARD,
        "group",
        invalid ? "border-red-500" : "hover:border-teal-500",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <button
          aria-label={`${name} 워크북 편집`}
          className="flex min-w-0 flex-1 cursor-pointer flex-col gap-1 text-left after:absolute after:inset-0 after:rounded-2xl after:content-['']"
          data-workbook-trigger={curriculum.id}
          onClick={onOpen}
          type="button"
        >
          <span className="flex items-center gap-1 px-1.5 text-title-2-semibold">
            <span className="w-[30px] shrink-0 text-teal-600">
              {formatOrder(order)}
            </span>
            <span
              className={cn(
                "min-w-0 flex-1 truncate",
                curriculum.title
                  ? "text-teal-grey-900 group-hover:text-teal-800"
                  : "text-teal-grey-400",
              )}
            >
              {curriculum.title || CURRICULUM_TITLE_PLACEHOLDER}
            </span>
          </span>
          <span className="pl-11">
            <CurriculumMeta curriculum={curriculum} />
          </span>
        </button>
        <span className="relative">
          <DragHandleButton handle={handle} label={`${name} 순서 바꾸기`} />
        </span>
      </div>
    </article>
  )
}
