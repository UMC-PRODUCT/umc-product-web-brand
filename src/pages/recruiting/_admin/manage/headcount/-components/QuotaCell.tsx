import { type ChangeEvent } from "react"

import { cn } from "@/utils/cn"

import { HeadcountValue } from "./HeadcountValue"

const MAX_QUOTA_DIGITS = 4
const INPUT_WIDTH_PADDING_CH = 0.5

const CELL_TONE = {
  valid: {
    number: "text-heading-4-semibold text-teal-500",
    unit: "text-title-3-medium text-teal-grey-400",
    editing:
      "focus-within:bg-teal-50 focus-within:shadow-[inset_0_0_0_1px_var(--color-teal-300)]",
  },
  invalid: {
    number: "text-heading-4-semibold text-red-500",
    unit: "text-title-3-medium text-red-300",
    editing: "bg-red-50 shadow-[inset_0_0_0_1px_var(--color-red-300)]",
  },
} as const

export function parseQuotaInput(raw: string) {
  const digits = raw.replace(/\D/g, "").slice(0, MAX_QUOTA_DIGITS)
  return digits === "" ? 0 : Number(digits)
}

interface QuotaCellProps {
  quota: number
  label: string
  invalid: boolean
  onQuotaChange?: (quota: number) => void
}

export function QuotaCell({
  quota,
  label,
  invalid,
  onQuotaChange,
}: QuotaCellProps) {
  const tone = invalid ? CELL_TONE.invalid : CELL_TONE.valid

  if (!onQuotaChange) {
    return (
      <td className={cn("bg-white", invalid && tone.editing)}>
        <HeadcountValue
          className="gap-px"
          count={quota}
          numberClassName={tone.number}
          unitClassName={tone.unit}
        />
      </td>
    )
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onQuotaChange(parseQuotaInput(event.target.value))
  }

  return (
    <td className={cn("bg-white", tone.editing)}>
      <label className="flex h-full w-full cursor-text items-center justify-center gap-px">
        <input
          aria-invalid={invalid || undefined}
          aria-label={label}
          className={cn("bg-transparent text-right outline-none", tone.number)}
          inputMode="numeric"
          maxLength={MAX_QUOTA_DIGITS}
          onChange={handleChange}
          onFocus={(event) => event.currentTarget.select()}
          style={{
            width: `${String(quota).length + INPUT_WIDTH_PADDING_CH}ch`,
          }}
          type="text"
          value={String(quota)}
        />
        <span aria-hidden="true" className={tone.unit}>
          명
        </span>
      </label>
    </td>
  )
}
