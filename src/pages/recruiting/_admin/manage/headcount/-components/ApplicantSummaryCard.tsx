import { PersonIcon } from "@umc-product/icons"
import { useId } from "react"

import { formatCount } from "./HeadcountValue"
import { type PartApplicantCount } from "./headcountTypes"
import { SectionCard } from "./SectionCard"
import { UpdatedAtLabel } from "./UpdatedAtLabel"

const PERSON_ICON_SIZE_PX = 30

interface ApplicantSummaryCardProps {
  title: string
  updatedAt: Date
  counts: readonly PartApplicantCount[]
}

export function ApplicantSummaryCard({
  title,
  updatedAt,
  counts,
}: ApplicantSummaryCardProps) {
  const titleId = useId()

  return (
    <SectionCard aria-labelledby={titleId}>
      <div className="flex flex-col gap-[34px]">
        <div className="flex min-h-7 items-center justify-between gap-4">
          <h2
            className="text-heading-4-semibold text-teal-grey-800"
            id={titleId}
          >
            {title}
          </h2>
          <UpdatedAtLabel updatedAt={updatedAt} />
        </div>
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {counts.map((count) => (
            <li key={count.partId}>
              <ApplicantCountCard
                count={count.applicantCount}
                label={count.label}
              />
            </li>
          ))}
        </ul>
      </div>
    </SectionCard>
  )
}

interface ApplicantCountCardProps {
  label: string
  count: number
}

export function ApplicantCountCard({ label, count }: ApplicantCountCardProps) {
  return (
    <div className="flex flex-col gap-4 overflow-hidden rounded-[10px] border border-teal-100 bg-teal-grey-50 px-5 pt-4 pb-5 shadow-drop-neutral-3 lg:px-8">
      <p className="text-teal-800 text-title-4-semibold">{label}</p>
      <p className="flex items-center gap-3 text-heading-2-semibold text-teal-600">
        <PersonIcon
          aria-hidden="true"
          className="shrink-0"
          size={PERSON_ICON_SIZE_PX}
          weight="fill"
        />
        <span className="flex items-center gap-1.5">
          <span>{formatCount(count)}</span>
          <span>명</span>
        </span>
      </p>
    </div>
  )
}
