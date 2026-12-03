import { ExpandLessIcon, ExpandMoreIcon } from "@umc-product/icons"
import { IconButton, SectionHeader, Skeleton } from "@umc-product/react"
import { useId, useState } from "react"

import { CurriculumMeta, formatOrder } from "./CurriculumMeta"
import { type Curriculum } from "./curriculumTypes"
import { WorkbookItem } from "./WorkbookItem"

export const CURRICULUM_CARD =
  "relative flex flex-col gap-4 rounded-2xl border border-teal-grey-100 bg-white px-6 py-7 shadow-drop-neutral-2"

interface CurriculumCardProps {
  order: number
  curriculum: Curriculum
}

export function CurriculumCard({ order, curriculum }: CurriculumCardProps) {
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()

  return (
    <article className={`${CURRICULUM_CARD} group hover:border-teal-500`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <SectionHeader
            className="group-hover:[&_h3]:text-teal-800!"
            level={3}
            number={formatOrder(order)}
            size="lg"
            title={curriculum.title}
          />
          <span className="pl-11">
            <CurriculumMeta curriculum={curriculum} />
          </span>
        </div>
        <IconButton
          aria-controls={panelId}
          aria-expanded={expanded}
          aria-label={`${curriculum.title} 워크북 ${expanded ? "접기" : "펼치기"}`}
          className="static! after:absolute after:inset-0 after:rounded-2xl after:content-['']"
          color="white"
          icon={expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
          onClick={() => setExpanded((current) => !current)}
          size="lg"
        />
      </div>
      {expanded && (
        <div className="relative flex flex-col gap-3" id={panelId}>
          <hr className="border-teal-grey-100" />
          <ol className="flex flex-col gap-3">
            {curriculum.workbooks.map((workbook, index) => (
              <li key={workbook.id}>
                <WorkbookItem order={index + 1} workbook={workbook} />
              </li>
            ))}
          </ol>
        </div>
      )}
    </article>
  )
}

export function CurriculumCardSkeleton() {
  return (
    <div aria-hidden="true" className={CURRICULUM_CARD}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton height={18} width="72%" />
          <Skeleton height={10} width="26%" />
        </div>
        <ExpandMoreIcon className="text-teal-grey-300" size={24} />
      </div>
    </div>
  )
}
