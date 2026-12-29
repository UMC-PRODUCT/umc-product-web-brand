import { TextButton } from "@umc-product/react"

import {
  DragHandleButton,
  type DragHandleProps,
} from "@/components/recruiting/SortableList"
import { cn } from "@/utils/cn"

import { type Workbook } from "./curriculumTypes"

export const WORKBOOK_TITLE_PLACEHOLDER = "워크북 이름을 작성해 주세요"
export const MISSION_PLACEHOLDER = "미션을 작성해 주세요."

const EDITABLE_TEXT =
  "border-b bg-transparent outline-none focus:border-teal-300"

function editableText(invalid: boolean) {
  return cn(EDITABLE_TEXT, invalid ? "border-red-500" : "border-transparent")
}

interface WorkbookEditItemProps {
  order: number
  workbook: Workbook
  handle: DragHandleProps
  showErrors: boolean
  onChange: (workbook: Workbook) => void
  onDelete: () => void
}

export function WorkbookEditItem({
  order,
  workbook,
  handle,
  showErrors,
  onChange,
  onDelete,
}: WorkbookEditItemProps) {
  const label = `WorkBook ${order}`
  const isTitleInvalid = showErrors && workbook.title.trim() === ""

  const changeMission = (missionId: string, title: string) => {
    onChange({
      ...workbook,
      missions: workbook.missions.map((mission) =>
        mission.id === missionId ? { ...mission, title } : mission,
      ),
    })
  }

  return (
    <div className="flex gap-5 rounded-2xl border border-teal-grey-100 bg-white py-5 pr-6 pl-5 hover:bg-teal-grey-50">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center gap-2 text-title-4-semibold">
          <span className="w-[100px] shrink-0 text-teal-600">{label}</span>
          <input
            aria-invalid={isTitleInvalid || undefined}
            aria-label={`${label} 이름`}
            className={cn(
              "min-w-0 flex-1 text-teal-grey-800 placeholder:text-teal-grey-500",
              editableText(isTitleInvalid),
            )}
            onChange={(event) =>
              onChange({ ...workbook, title: event.target.value })
            }
            placeholder={WORKBOOK_TITLE_PLACEHOLDER}
            value={workbook.title}
          />
        </div>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-body-3-medium text-teal-grey-600 md:pl-[105px]">
          {workbook.missions.map((mission, index) => {
            const isMissionInvalid = showErrors && mission.title.trim() === ""
            return (
              <li key={mission.id}>
                <input
                  aria-invalid={isMissionInvalid || undefined}
                  aria-label={`${label} 미션 ${index + 1}`}
                  className={cn(
                    "w-full placeholder:text-teal-grey-400",
                    editableText(isMissionInvalid),
                  )}
                  onChange={(event) =>
                    changeMission(mission.id, event.target.value)
                  }
                  placeholder={MISSION_PLACEHOLDER}
                  value={mission.title}
                />
              </li>
            )
          })}
        </ul>
      </div>
      <div className="flex shrink-0 items-start gap-2">
        <TextButton
          aria-label={`${label} 삭제`}
          color="neutral"
          onClick={onDelete}
          size="md"
        >
          삭제
        </TextButton>
        <DragHandleButton handle={handle} label={`${label} 순서 바꾸기`} />
      </div>
    </div>
  )
}
