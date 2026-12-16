import { CurriculumCard } from "./CurriculumCard"
import { type Curriculum } from "./curriculumTypes"

export const EMPTY_CURRICULUM_MESSAGE = "현재 등록된 커리큘럼이 없어요."

export function EmptyCurriculum() {
  return (
    <p className="flex min-h-[300px] items-center justify-center text-body-3-medium text-teal-grey-400">
      {EMPTY_CURRICULUM_MESSAGE}
    </p>
  )
}

export function CurriculumReadOnlyList({
  curriculums,
}: {
  curriculums: readonly Curriculum[]
}) {
  if (curriculums.length === 0) return <EmptyCurriculum />

  return (
    <ol className="flex flex-col gap-4">
      {curriculums.map((curriculum, index) => (
        <li key={curriculum.id}>
          <CurriculumCard curriculum={curriculum} order={index + 1} />
        </li>
      ))}
    </ol>
  )
}
