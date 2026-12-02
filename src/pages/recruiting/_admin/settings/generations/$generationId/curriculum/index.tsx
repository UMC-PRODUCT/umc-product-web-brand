import { createFileRoute } from "@tanstack/react-router"
import { SegmentedControl } from "@umc-product/react"
import { useState } from "react"

import { CurriculumBoard } from "./-components/CurriculumBoard"
import {
  CURRICULUM_PARTS,
  type CurriculumPart,
  SAMPLE_CURRICULUMS,
} from "./-data/sampleCurriculums"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/curriculum/",
)({
  component: CurriculumPage,
})

function CurriculumPage() {
  const [part, setPart] = useState<CurriculumPart>("design")
  const [curriculumsByPart, setCurriculumsByPart] = useState(SAMPLE_CURRICULUMS)

  return (
    <div className="mx-auto flex max-w-[1132px] flex-col gap-4 px-4 py-12">
      <h1 className="sr-only">커리큘럼</h1>
      <SegmentedControl
        aria-label="파트"
        items={CURRICULUM_PARTS}
        onValueChange={setPart}
        value={part}
      />
      {CURRICULUM_PARTS.map(({ value, label }) => (
        <div hidden={value !== part} key={value}>
          <CurriculumBoard
            canEdit
            curriculums={curriculumsByPart[value]}
            onSave={(curriculums) =>
              setCurriculumsByPart((current) => ({
                ...current,
                [value]: curriculums,
              }))
            }
            partLabel={label}
          />
        </div>
      ))}
    </div>
  )
}
