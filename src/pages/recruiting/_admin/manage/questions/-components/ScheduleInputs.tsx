import { type ChangeEvent, useLayoutEffect, useRef } from "react"

import { BoxInput } from "@/components/recruiting/BoxInput"
import {
  DATE_MASK,
  formatMaskedInput,
  TIME_MASK,
} from "@/pages/recruiting/_admin/settings/generations/-components/generationForm"
import { cn } from "@/utils/cn"

import { type ScheduleField } from "./recruitingSchedule"

const DATE_PLACEHOLDER = "YYYY-MM-DD"
const TIME_PLACEHOLDER = "00:00"

export interface ScheduleInputHandlers {
  isInvalid: (field: ScheduleField) => boolean
  onValueChange: (field: ScheduleField, value: string) => void
  onFocus: (field: ScheduleField) => void
  onBlur: (field: ScheduleField) => void
}

interface ScheduleTextInputProps {
  field: ScheduleField
  value: string
  kind: "date" | "time"
  label: string
  leading?: string
  attachedTime?: boolean
  describedBy?: string
  handlers: ScheduleInputHandlers
}

function ScheduleTextInput({
  field,
  value,
  kind,
  label,
  leading,
  attachedTime = false,
  describedBy,
  handlers,
}: ScheduleTextInputProps) {
  const caretRef = useRef<{ input: HTMLInputElement; caret: number } | null>(
    null,
  )

  useLayoutEffect(() => {
    const pending = caretRef.current
    if (!pending) return
    caretRef.current = null
    pending.input.setSelectionRange(pending.caret, pending.caret)
  })

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const { inputType } = event.nativeEvent as InputEvent
    const masked = formatMaskedInput(
      input.value,
      input.selectionStart ?? input.value.length,
      kind === "date" ? DATE_MASK : TIME_MASK,
      { deleting: inputType?.startsWith("delete") ?? false },
    )
    if (masked.value === value) {
      requestAnimationFrame(() =>
        input.setSelectionRange(masked.caret, masked.caret),
      )
      return
    }
    caretRef.current = { input, caret: masked.caret }
    handlers.onValueChange(field, masked.value)
  }

  const isDate = kind === "date"
  const fieldClassName = isDate
    ? cn(
        "w-[152px]",
        attachedTime && "rounded-r-none focus-within:z-20! data-invalid:z-10",
      )
    : "-ml-px w-[76px] rounded-l-none focus-within:z-20! data-invalid:z-10"

  return (
    <BoxInput
      aria-describedby={describedBy}
      aria-label={label}
      aria-required="true"
      autoComplete="off"
      fieldClassName={fieldClassName}
      inputMode="numeric"
      invalid={handlers.isInvalid(field)}
      leading={leading}
      onBlur={() => handlers.onBlur(field)}
      onChange={handleChange}
      onFocus={() => handlers.onFocus(field)}
      placeholder={isDate ? DATE_PLACEHOLDER : TIME_PLACEHOLDER}
      value={value}
    />
  )
}

interface DateTimeBoxProps {
  label: string
  leading?: string
  dateField: ScheduleField
  dateValue: string
  timeField?: ScheduleField
  timeValue?: string
  describedBy?: string
  handlers: ScheduleInputHandlers
}

export function DateTimeBox({
  label,
  leading,
  dateField,
  dateValue,
  timeField,
  timeValue = "",
  describedBy,
  handlers,
}: DateTimeBoxProps) {
  return (
    <div className="flex">
      <ScheduleTextInput
        attachedTime={timeField !== undefined}
        describedBy={describedBy}
        field={dateField}
        handlers={handlers}
        kind="date"
        label={`${label} 날짜`}
        leading={leading}
        value={dateValue}
      />
      {timeField && (
        <ScheduleTextInput
          describedBy={describedBy}
          field={timeField}
          handlers={handlers}
          kind="time"
          label={`${label} 시간`}
          value={timeValue}
        />
      )}
    </div>
  )
}
