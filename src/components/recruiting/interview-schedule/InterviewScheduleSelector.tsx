import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { cn } from "@/utils/cn"

import {
  buildInterviewScheduleGrid,
  formatSlotLabel,
  sortSlots,
} from "./interviewSlots"

export const EMPTY_SCHEDULE_MESSAGE = "선택할 수 있는 면접 일정이 없어요."

interface InterviewScheduleSelectorProps {
  // 서버 interviewSlots: 면접을 보는 30분 칸의 시작 시각
  slots: readonly string[]
  // 고른 칸의 시작 시각
  value: readonly string[]
  onValueChange?: (value: string[]) => void
  readOnly?: boolean
  disabled?: boolean
  // 필수 문항 미응답 강조
  invalid?: boolean
  "aria-labelledby"?: string
  "aria-describedby"?: string
  className?: string
}

type Direction = "up" | "down" | "left" | "right"

const ARROW_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
}

function cellKey(rowIndex: number, dayIndex: number): string {
  return `${rowIndex}:${dayIndex}`
}

// 면접 가능 일정 선택 표. Figma 일정 선택 컴포넌트(1994:217961, Schedule_Selector 2188:303231)
// 칸을 누르거나 누른 채 끌어 켜고 끄고, 방향키로 칸을 옮긴다. readOnly면 고른 칸만 보여 준다
export function InterviewScheduleSelector({
  slots,
  value,
  onValueChange,
  readOnly = false,
  disabled = false,
  invalid = false,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  className,
}: InterviewScheduleSelectorProps) {
  const grid = useMemo(() => buildInterviewScheduleGrid(slots), [slots])
  const selected = useMemo(() => new Set(value), [value])
  const interactive = !readOnly && !disabled

  // 행 순서대로 칸 값(없으면 null)
  const cells = useMemo(
    () =>
      grid.rows.map((row) =>
        grid.days.map((day) => grid.cell(day.key, row.start)),
      ),
    [grid],
  )

  // 끄는 동안 부모가 다시 그리기 전에도 지나간 칸을 바로 반영하려고 최신 선택을 ref로 둔다
  const workingRef = useRef(selected)
  workingRef.current = selected
  // 누른 칸의 새 상태(true면 켜기). 끌고 있지 않으면 null
  const dragRef = useRef<boolean | null>(null)
  // 끌기에서 마지막으로 지나간 칸. 마우스가 빨라 중간 칸을 건너뛰면 사이 칸도 채운다
  const lastDragCellRef = useRef<{ row: number; day: number } | null>(null)
  // 마우스 pointerdown에서 이미 바꿨다면 뒤따르는 click은 무시한다
  const skipClickRef = useRef(false)
  const buttonRefs = useRef(new Map<string, HTMLButtonElement>())
  const [activeKey, setActiveKey] = useState<string | null>(null)

  useEffect(() => {
    const endDrag = () => {
      dragRef.current = null
      lastDragCellRef.current = null
      // 다른 칸에서 손을 떼면 click이 칸에 오지 않아 무시 표시가 남는다.
      // 그대로 두면 다음 키보드 Enter·Space 선택이 무시되므로 이번 click이 지난 뒤 지운다
      window.setTimeout(() => {
        skipClickRef.current = false
      }, 0)
    }
    window.addEventListener("pointerup", endDrag)
    window.addEventListener("pointercancel", endDrag)
    return () => {
      window.removeEventListener("pointerup", endDrag)
      window.removeEventListener("pointercancel", endDrag)
    }
  }, [])

  const setSlot = (slot: string, wantSelected: boolean) => {
    if (workingRef.current.has(slot) === wantSelected) return
    const next = new Set(workingRef.current)
    if (wantSelected) next.add(slot)
    else next.delete(slot)
    workingRef.current = next
    onValueChange?.(sortSlots([...next]))
  }

  const handlePointerDown = (
    event: PointerEvent,
    slot: string,
    row: number,
    day: number,
  ) => {
    // 터치는 스크롤과 구분되지 않아 끌기를 지원하지 않고 click으로 처리한다
    if (event.pointerType === "touch" || event.button > 0) return
    const wantSelected = !workingRef.current.has(slot)
    dragRef.current = wantSelected
    lastDragCellRef.current = { row, day }
    skipClickRef.current = true
    setSlot(slot, wantSelected)
  }

  const handlePointerEnter = (slot: string, row: number, day: number) => {
    const wantSelected = dragRef.current
    if (wantSelected === null) return
    const last = lastDragCellRef.current
    // 같은 열이나 같은 행에서 칸을 건너뛰었다면 사이 칸도 같은 상태로 바꾼다
    if (last && (last.day === day || last.row === row)) {
      const rowStep = Math.sign(row - last.row)
      const dayStep = Math.sign(day - last.day)
      let r = last.row + rowStep
      let d = last.day + dayStep
      while (r !== row || d !== day) {
        const between = cells[r]?.[d]
        if (between) setSlot(between, wantSelected)
        r += rowStep
        d += dayStep
      }
    }
    lastDragCellRef.current = { row, day }
    setSlot(slot, wantSelected)
  }

  const handleClick = (slot: string) => {
    if (skipClickRef.current) {
      skipClickRef.current = false
      return
    }
    setSlot(slot, !workingRef.current.has(slot))
  }

  const findEnabledCell = (
    rowIndex: number,
    dayIndex: number,
    direction: Direction,
  ): { rowIndex: number; dayIndex: number } | null => {
    // 위아래는 같은 날짜 안에서 움직인다
    if (direction === "up" || direction === "down") {
      const step = direction === "up" ? -1 : 1
      for (let row = rowIndex + step; cells[row]; row += step) {
        if (cells[row]?.[dayIndex]) return { rowIndex: row, dayIndex }
      }
      return null
    }
    // 좌우는 옆 날짜에서 가장 가까운 시간으로 간다. 같은 시간만 찾으면 날짜마다 시간이 다를 때
    // 키보드로 닿지 못하는 칸이 생긴다
    const step = direction === "left" ? -1 : 1
    for (let day = dayIndex + step; grid.days[day]; day += step) {
      let nearest: number | null = null
      for (let row = 0; row < cells.length; row += 1) {
        if (!cells[row]?.[day]) continue
        if (
          nearest === null ||
          Math.abs(row - rowIndex) < Math.abs(nearest - rowIndex)
        ) {
          nearest = row
        }
      }
      if (nearest !== null) return { rowIndex: nearest, dayIndex: day }
    }
    return null
  }

  const handleKeyDown = (
    event: KeyboardEvent,
    rowIndex: number,
    dayIndex: number,
  ) => {
    const direction = ARROW_DIRECTIONS[event.key]
    if (!direction) return
    event.preventDefault()
    const target = findEnabledCell(rowIndex, dayIndex, direction)
    if (!target) return
    buttonRefs.current.get(cellKey(target.rowIndex, target.dayIndex))?.focus()
  }

  if (grid.days.length === 0) {
    return (
      <p className="text-body-2-regular text-neutral-weak-500">
        {EMPTY_SCHEDULE_MESSAGE}
      </p>
    )
  }

  // 방향키로 들어올 칸이 정해지기 전에는 첫 번째로 고를 수 있는 칸에서 Tab이 멈춘다
  const firstEnabledKey = (() => {
    for (let row = 0; row < cells.length; row += 1) {
      for (let day = 0; day < grid.days.length; day += 1) {
        if (cells[row]?.[day]) return cellKey(row, day)
      }
    }
    return null
  })()
  const tabStopKey = activeKey ?? firstEnabledKey

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-(--umc-radius-12) p-(--umc-spacing-padding-8)",
        // 필수 문항 미응답 강조. 테두리 대신 바깥 윤곽선으로 그려 표 크기가 변하지 않게 한다
        invalid &&
          "outline-(color:--umc-color-border-error-strong-500) outline-1 outline-solid",
        // 끌어서 고르는 동안 텍스트가 선택되지 않게 한다
        interactive && "select-none",
        className,
      )}
      data-invalid={invalid ? "" : undefined}
    >
      {/* 날짜 열은 남은 폭을 나눠 가진다(2일~6일). 시간 라벨 열 폭 100(Figma 라벨 86 + 오른쪽 여백 12) */}
      <table
        aria-describedby={describedBy}
        aria-labelledby={labelledBy}
        className="w-full min-w-[560px] table-fixed border-separate border-spacing-x-(--umc-spacing-gap-8) border-spacing-y-[2px]"
      >
        <thead>
          <tr>
            <th className="w-[100px]" scope="col">
              <span className="sr-only">시간</span>
            </th>
            {grid.days.map((day) => (
              <th
                className="pb-(--umc-spacing-padding-8) text-center font-medium text-[13px] text-brand-strong-800 leading-[1.5]"
                key={day.key}
                scope="col"
              >
                {day.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row, rowIndex) => (
            <tr key={row.start}>
              {/* Figma Time Slot Label: 13px Medium, Text/Neutral/Weak-500 */}
              <th
                className="pr-(--umc-spacing-padding-12) text-right font-medium text-[13px] text-neutral-weak-500 leading-[1.5]"
                scope="row"
              >
                {row.label}
              </th>
              {grid.days.map((day, dayIndex) => {
                const slot = cells[rowIndex]?.[dayIndex] ?? null
                const isSelected = slot !== null && selected.has(slot)
                const key = cellKey(rowIndex, dayIndex)
                return (
                  <td className="p-0" key={day.key}>
                    <ScheduleCell
                      disabled={disabled}
                      interactive={interactive}
                      isSelected={isSelected}
                      label={slot ? formatSlotLabel(slot) : ""}
                      onClick={() => slot && handleClick(slot)}
                      onFocus={() => setActiveKey(key)}
                      onKeyDown={(event) =>
                        handleKeyDown(event, rowIndex, dayIndex)
                      }
                      onPointerDown={(event) =>
                        slot &&
                        handlePointerDown(event, slot, rowIndex, dayIndex)
                      }
                      onPointerEnter={() =>
                        slot && handlePointerEnter(slot, rowIndex, dayIndex)
                      }
                      registerRef={(element) => {
                        if (element) buttonRefs.current.set(key, element)
                        else buttonRefs.current.delete(key)
                      }}
                      tabStop={key === tabStopKey}
                      unavailable={slot === null}
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface ScheduleCellProps {
  isSelected: boolean
  // 면접 칸이 아니라 고를 수 없는 칸
  unavailable: boolean
  interactive: boolean
  disabled: boolean
  label: string
  tabStop: boolean
  onClick: () => void
  onFocus: () => void
  onKeyDown: (event: KeyboardEvent) => void
  onPointerDown: (event: PointerEvent) => void
  onPointerEnter: () => void
  registerRef: (element: HTMLButtonElement | null) => void
}

// Figma Time Slot_Cell: 높이 28, 모서리 6, 안쪽 테두리 1px(border/neutral/weaker-100).
// 기본 fill/neutral/weaker-50, Hover fill/neutral/medium-100, Selected fill/primary-inverse/weak-400(#39a9a1)
const CELL_BASE =
  "block h-[28px] w-full rounded-(--umc-radius-6) border border-neutral-weaker-100 bg-fill-neutral-weaker-50"

function ScheduleCell({
  isSelected,
  unavailable,
  interactive,
  disabled,
  label,
  tabStop,
  onClick,
  onFocus,
  onKeyDown,
  onPointerDown,
  onPointerEnter,
  registerRef,
}: ScheduleCellProps) {
  if (unavailable || !interactive) {
    return (
      <span
        className={cn(
          CELL_BASE,
          // 면접 칸이 아니거나 비활성이면 흐리게 보여 고를 수 없음을 알린다
          (unavailable || disabled) && "opacity-50",
          isSelected && "bg-fill-primary-inverse-weak-400",
        )}
        data-selected={isSelected ? "true" : undefined}
        data-unavailable={unavailable ? "" : undefined}
      >
        {isSelected && <span className="sr-only">선택함</span>}
      </span>
    )
  }

  return (
    <button
      aria-label={label}
      aria-pressed={isSelected}
      className={cn(
        CELL_BASE,
        "cursor-pointer touch-manipulation hover:bg-fill-neutral-medium-100",
        "focus-visible:outline-(color:--umc-color-border-primary-strong-500) focus-visible:outline-2 focus-visible:outline-offset-1",
        "aria-pressed:bg-fill-primary-inverse-weak-400 aria-pressed:hover:bg-fill-primary-inverse-weak-400",
      )}
      onClick={onClick}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
      ref={registerRef}
      tabIndex={tabStop ? 0 : -1}
      type="button"
    />
  )
}
