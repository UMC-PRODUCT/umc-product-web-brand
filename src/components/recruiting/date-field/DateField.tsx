import { CalendarIcon } from "@umc-product/icons"
import { Calendar, IconButton, TextFieldBox } from "@umc-product/react"
import { Popover } from "radix-ui"
import { type ChangeEvent, useRef, useState } from "react"

import { cn } from "@/utils/cn"

import {
  caretAfterFormat,
  formatDate,
  formatDateInput,
  isFutureDate,
  isPartialDateText,
  MIN_DATE_YEAR,
  parseDateText,
} from "./dateValue"

export const DATE_PLACEHOLDER = "YYYY-MM-DD"
export const CALENDAR_BUTTON_LABEL = "캘린더 열기"
export const CALENDAR_DIALOG_LABEL = "날짜 선택"

// 줄 높이 44 안에서 버튼(26)이 가운데 있어 버튼 아래에 남는 9px만큼 올려 버튼에 붙인다.
// Figma 2202:317131에서도 입력 칸 아래쪽을 9px 덮는다
const POPUP_SIDE_OFFSET = -9
const VIEWPORT_PADDING = 8

interface DateFieldProps {
  // YYYY-MM-DD 모양의 글자. 입력 중에는 일부만 들어 있을 수 있다
  value: string
  onValueChange: (value: string) => void
  // 오늘 이후 날짜를 고르거나 끝까지 입력했을 때 부른다. 값은 바꾸지 않는다
  onFutureDate?: () => void
  readOnly?: boolean
  disabled?: boolean
  invalid?: boolean
  required?: boolean
  // 입력 안내 글자. 기본은 YYYY-MM-DD
  placeholder?: string
  // 브라우저 자동 완성 힌트. 생년월일이면 "bday"
  autoComplete?: string
  "aria-label"?: string
  "aria-labelledby"?: string
  className?: string
}

// 날짜를 직접 입력하거나 옆 캘린더 버튼으로 고르는 입력 칸.
// 오늘 이후 날짜는 달력에서 막지 않고(비활성으로 그리지 않고) 고르면 onFutureDate로 알린다
export function DateField({
  value,
  onValueChange,
  onFutureDate,
  readOnly = false,
  disabled = false,
  invalid = false,
  required,
  placeholder = DATE_PLACEHOLDER,
  autoComplete,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}: DateFieldProps) {
  const [open, setOpen] = useState(false)
  const [viewMonth, setViewMonth] = useState(() => new Date())
  // 입력 칸을 벗어난 뒤에만 덜 쓴 날짜를 오류로 본다
  const [touched, setTouched] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const skipMonthChangeRef = useRef(false)

  const selected = parseDateText(value)
  const isFuture = selected !== null && isFutureDate(selected)
  // 열 자리를 다 채웠는데 없는 날짜(2025-02-30)이거나 1900년 이전인 경우
  const isUnreadable = value.length >= 10 && selected === null
  const showInvalid =
    invalid || isFuture || isUnreadable || (touched && isPartialDateText(value))

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const next = formatDateInput(input.value)
    const caret = caretAfterFormat(
      input.value,
      input.selectionStart ?? input.value.length,
    )
    // 값을 다시 쓰면 커서가 맨 뒤로 가서 가운데 숫자를 고칠 수 없다. React가 값을 쓴 뒤 제자리로 돌린다
    queueMicrotask(() => {
      if (document.activeElement === input)
        input.setSelectionRange(caret, caret)
    })
    setTouched(false)
    // 숫자가 아닌 글자만 더한 입력은 값이 같아 알릴 것이 없다
    if (next === value) return
    onValueChange(next)
    const date = parseDateText(next)
    if (!date) return
    // 열려 있는 달력도 입력한 날짜의 달로 옮긴다
    setViewMonth(date)
    // 날짜를 다 쓴 순간에 한 번만 알린다. 글자는 남겨 고칠 수 있게 한다
    if (isFutureDate(date)) onFutureDate?.()
  }

  const handleOpenChange = (next: boolean) => {
    // 열 때 입력한 날짜의 달을, 없으면 이번 달을 보여 준다
    if (next) setViewMonth(parseDateText(value) ?? new Date())
    setOpen(next)
  }

  // 팝업이 화면 아래로 잘리면 다 보일 만큼만 페이지를 내린다. 팝업은 버튼을 따라 움직인다.
  // 막 열린 팝업은 아직 자리를 잡기 전이라 입력 줄의 위치로 계산한다
  const scrollToFit = () => {
    if (!anchorRef.current || !contentRef.current) return
    const popupBottom =
      anchorRef.current.getBoundingClientRect().bottom +
      POPUP_SIDE_OFFSET +
      contentRef.current.offsetHeight
    const overflow = popupBottom + VIEWPORT_PADDING - window.innerHeight
    if (overflow > 0) window.scrollBy({ top: overflow })
  }

  const handlePick = (date: Date) => {
    if (isFutureDate(date)) {
      // 값과 달력은 그대로 둔다. 달력이 뒤쪽 달의 날짜를 눌러 달을 넘기려 하면 막는다
      skipMonthChangeRef.current = true
      queueMicrotask(() => {
        skipMonthChangeRef.current = false
      })
      onFutureDate?.()
      return
    }
    onValueChange(formatDate(date))
    setTouched(false)
    // 닫으면 Radix가 포커스를 캘린더 버튼으로 돌려 준다
    setOpen(false)
  }

  return (
    <Popover.Root onOpenChange={handleOpenChange} open={open}>
      {/* 입력 칸과 캘린더 버튼을 담은 줄 전체를 기준점으로 둔다. 줄의 왼쪽 끝이 입력 칸의 왼쪽 끝이다.
          입력 칸만 기준점으로 두면 Radix가 Trigger를 기준점으로 잘못 잡아 팝업이 화면 모서리에 뜬다 */}
      <Popover.Anchor asChild>
        <div
          className={cn(
            "flex items-center gap-(--umc-spacing-gap-8)",
            className,
          )}
          ref={anchorRef}
        >
          {/* Figma 입력 칸 너비는 비었을 때 133, 채웠을 때 117. 값이 바뀔 때 튀지 않게 133으로 고정한다.
            높이 44, 가로 여백 16, 모서리 14, 안쪽 테두리 1px은 디자인 시스템 TextFieldBox md와 같다 */}
          <div className="w-[133px]">
            <TextFieldBox
              aria-label={ariaLabel}
              aria-labelledby={ariaLabelledBy}
              autoComplete={autoComplete}
              clearable={false}
              disabled={disabled}
              inputMode="numeric"
              invalid={showInvalid}
              onBlur={() => setTouched(true)}
              onChange={handleChange}
              placeholder={placeholder}
              readOnly={readOnly}
              required={required}
              size="md"
              value={value}
            />
          </div>

          {!readOnly && (
            <Popover.Trigger asChild>
              <IconButton
                aria-label={CALENDAR_BUTTON_LABEL}
                className={cn(
                  // Figma 캘린더 버튼: 26x26, 모서리 8, 아이콘 24px #606262(Icon/Neutral/Strong-600).
                  // 기본은 배경 없음, hover와 열린 상태는 #e2e3e3(Fill/Neutral/Strong-200)
                  "text-icon-neutral-strong-600",
                  "[--umc-icon-button-bg:transparent]",
                  "[--umc-icon-button-bg-pressed:var(--umc-color-fill-neutral-strong-200)]",
                  "[--umc-icon-button-inset-shadow-pressed:0_0_#0000]",
                  "data-[state=open]:[--umc-icon-button-bg:var(--umc-color-fill-neutral-strong-200)]",
                )}
                color="neutral"
                disabled={disabled}
                icon={<CalendarIcon />}
                size="md"
                variant="weak"
              />
            </Popover.Trigger>
          )}
        </div>
      </Popover.Anchor>

      <Popover.Portal>
        <Popover.Content
          aria-label={CALENDAR_DIALOG_LABEL}
          // Figma 팝업은 입력 칸 왼쪽보다 24px 왼쪽에서 시작한다.
          // 위로 뒤집히지 않고 항상 캘린더 버튼 바로 아래에 붙는다
          align="start"
          alignOffset={-24}
          className={cn(
            "z-50 max-w-(--radix-popover-content-available-width) rounded-(--umc-radius-12) outline-none",
            // Figma 그림자 0 4px 16px rgba(239,240,240,0.5). 토큰 drop-neutral-3은 불투명도가 0.3이라 맞지 않는다
            "shadow-[0_4px_16px_0_rgba(239,240,240,0.5)]",
          )}
          avoidCollisions={false}
          collisionPadding={VIEWPORT_PADDING}
          onInteractOutside={(event) => {
            // 달력을 연 채 입력 칸을 눌러 고쳐 쓸 수 있게 한다
            if (
              event.target instanceof Node &&
              anchorRef.current?.contains(event.target)
            ) {
              event.preventDefault()
            }
          }}
          onOpenAutoFocus={(event) => {
            // 이전 달 버튼 대신 날짜 칸으로 포커스를 보낸다
            event.preventDefault()
            scrollToFit()
            contentRef.current
              ?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')
              ?.focus()
          }}
          ref={contentRef}
          side="bottom"
          sideOffset={POPUP_SIDE_OFFSET}
        >
          <Calendar
            headerLayout="start"
            // 입력 칸이 오류로 보는 1900년 이전 날짜는 달력에서도 고르지 못하게 한다
            isDateDisabled={(date) => date.getFullYear() < MIN_DATE_YEAR}
            month={viewMonth}
            onMonthChange={(month) => {
              if (!skipMonthChangeRef.current) setViewMonth(month)
            }}
            onValueChange={handlePick}
            value={selected}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
