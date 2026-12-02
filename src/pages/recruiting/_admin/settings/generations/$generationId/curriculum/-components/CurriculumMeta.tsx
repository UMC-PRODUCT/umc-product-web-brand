import { type Curriculum, countMissions } from "./curriculumTypes"

export function formatOrder(order: number) {
  return String(order).padStart(2, "0")
}

export function CurriculumMeta({ curriculum }: { curriculum: Curriculum }) {
  return (
    <span className="flex items-center gap-1 text-body-2-medium text-teal-grey-500">
      <span>{`워크북 ${curriculum.workbooks.length}개`}</span>
      <span
        aria-hidden="true"
        className="size-[3px] rounded-full bg-teal-grey-300"
      />
      <span>{`미션 ${countMissions(curriculum)}개`}</span>
    </span>
  )
}
