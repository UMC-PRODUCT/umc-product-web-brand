import {
  Calendar,
  type CalendarRange,
  CalendarScheduleCard,
} from "@umc-product/react"
import { type MouseEvent, useRef } from "react"

import { type ScheduleCard } from "./recruitingSchedule"

const DAYS_PER_WEEK = 7
const DAY_BUTTON_SELECTOR = ".umc-calendar__day"
const DISABLED_DAY_SELECTOR = `${DAY_BUTTON_SELECTOR}[aria-disabled="true"]`

function firstVisibleDayOf(month: Date): Date {
  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const daysSinceMonday = (first.getDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK
  return new Date(
    first.getFullYear(),
    first.getMonth(),
    first.getDate() - daysSinceMonday,
  )
}

interface ScheduleCalendarProps {
  month: Date
  onMonthChange: (month: Date) => void
  ranges: readonly CalendarRange[]
  cards: readonly ScheduleCard[]
  isDateDisabled: (date: Date) => boolean
  onPick: (date: Date) => void
  onDisabledPick: (date: Date) => void
}

export function ScheduleCalendar({
  month,
  onMonthChange,
  ranges,
  cards,
  isDateDisabled,
  onPick,
  onDisabledPick,
}: ScheduleCalendarProps) {
  const calendarRef = useRef<HTMLDivElement>(null)

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target instanceof Element)) return
    const disabledDay = event.target.closest(DISABLED_DAY_SELECTOR)
    if (!disabledDay || !calendarRef.current) return
    const days = Array.from(
      calendarRef.current.querySelectorAll(DAY_BUTTON_SELECTOR),
    )
    const index = days.indexOf(disabledDay)
    if (index < 0) return
    const firstDay = firstVisibleDayOf(month)
    onDisabledPick(
      new Date(
        firstDay.getFullYear(),
        firstDay.getMonth(),
        firstDay.getDate() + index,
      ),
    )
  }

  return (
    <div className="flex w-[406px] shrink-0 flex-col gap-(--umc-spacing-gap-16) rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-white px-[13px] pt-[9px] pb-[11px]">
      <div
        className="px-[2px]"
        onClickCapture={handleClickCapture}
        ref={calendarRef}
      >
        <Calendar
          headerLayout="start"
          isDateDisabled={isDateDisabled}
          month={month}
          onMonthChange={onMonthChange}
          onValueChange={onPick}
          ranges={ranges}
          value={null}
        />
      </div>
      {cards.length > 0 && (
        <ul aria-label="설정한 모집 일정" className="flex flex-col gap-2">
          {cards.map((card) => (
            <li key={card.row}>
              <CalendarScheduleCard
                end={card.end}
                label={null}
                start={card.start}
                title={card.title}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
