import { type ChangeEvent, useId } from "react"

import { cn } from "@/utils/cn"

import {
  describeApplicantCount,
  formatApplicantCount,
  QuotaRatioValue,
} from "./HeadcountValue"

const MAX_QUOTA_DIGITS = 4
const INPUT_WIDTH_PADDING_CH = 0.5

const CELL_NUMBER = "text-heading-4-semibold text-teal-500"
const CELL_UNIT = "text-title-3-medium text-teal-grey-400"
const CELL_EDITING =
  "focus-within:bg-teal-50 focus-within:shadow-[inset_0_0_0_1px_var(--color-teal-300)]"

export function parseQuotaInput(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, MAX_QUOTA_DIGITS)
  return digits === "" ? 0 : Number(digits)
}

interface QuotaCellProps {
  quota: number
  applicantCount: number | null
  label: string
  onQuotaChange?: (quota: number) => void
}

export function QuotaCell({
  quota,
  applicantCount,
  label,
  onQuotaChange,
}: QuotaCellProps) {
  if (!onQuotaChange) {
    return (
      <td className="bg-white">
        <QuotaRatioValue
          applicantCount={applicantCount}
          numberClassName={CELL_NUMBER}
          quota={quota}
          unitClassName={CELL_UNIT}
        />
      </td>
    )
  }

  return (
    <EditableQuotaCell
      applicantCount={applicantCount}
      label={label}
      onQuotaChange={onQuotaChange}
      quota={quota}
    />
  )
}

interface EditableQuotaCellProps {
  quota: number
  applicantCount: number | null
  label: string
  onQuotaChange: (quota: number) => void
}

function EditableQuotaCell({
  quota,
  applicantCount,
  label,
  onQuotaChange,
}: EditableQuotaCellProps) {
  const applicantDescriptionId = useId()
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onQuotaChange(parseQuotaInput(event.target.value))
  }

  return (
    <td className={cn("bg-white", CELL_EDITING)}>
      <label className="flex h-full w-full cursor-text items-center justify-center gap-px">
        <span className={cn("flex items-center", CELL_NUMBER)}>
          <input
            aria-describedby={applicantDescriptionId}
            aria-label={label}
            className="bg-transparent text-right outline-none"
            inputMode="numeric"
            onChange={handleChange}
            onFocus={(event) => event.currentTarget.select()}
            style={{
              width: `${String(quota).length + INPUT_WIDTH_PADDING_CH}ch`,
            }}
            type="text"
            value={String(quota)}
          />
          <span aria-hidden="true">
            {`/${formatApplicantCount(applicantCount)}`}
          </span>
        </span>
        <span aria-hidden="true" className={CELL_UNIT}>
          명
        </span>
        <span className="sr-only" id={applicantDescriptionId}>
          {describeApplicantCount(applicantCount)}
        </span>
      </label>
    </td>
  )
}
