import { act, fireEvent, render, screen, within } from "@testing-library/react"
import { useState } from "react"
import { describe, expect, it, vi } from "vitest"

import {
  EMPTY_SCHEDULE_MESSAGE,
  InterviewScheduleSelector,
} from "./InterviewScheduleSelector"

const SLOT_0900 = "2026-10-24T09:00:00+09:00"
const SLOT_0930 = "2026-10-24T09:30:00+09:00"
const SLOT_1000 = "2026-10-24T10:00:00+09:00"
const SLOT_NEXT = "2026-10-25T09:00:00+09:00"
// 25일에는 09:30 칸이 없다
const SLOTS = [SLOT_0900, SLOT_0930, SLOT_1000, SLOT_NEXT]

function Controlled({
  onChange,
  initial = [],
}: {
  onChange?: (value: string[]) => void
  initial?: string[]
}) {
  const [value, setValue] = useState<string[]>(initial)
  return (
    <InterviewScheduleSelector
      onValueChange={(next) => {
        setValue(next)
        onChange?.(next)
      }}
      slots={SLOTS}
      value={value}
    />
  )
}

function cell(label: string) {
  return screen.getByRole("button", { name: label })
}

describe("InterviewScheduleSelector 수정 가능", () => {
  it("칸을 누르면 켜고 다시 누르면 끈다", () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.click(cell("10월 24일 토 09:00 ~ 09:30"))
    expect(onChange).toHaveBeenLastCalledWith([SLOT_0900])
    expect(cell("10월 24일 토 09:00 ~ 09:30")).toHaveAttribute(
      "aria-pressed",
      "true",
    )

    fireEvent.click(cell("10월 24일 토 09:00 ~ 09:30"))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it("마우스를 누른 채 끌면 지나간 칸을 누른 칸의 새 상태로 바꾼다", () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.pointerDown(cell("10월 24일 토 09:00 ~ 09:30"), { button: 0 })
    fireEvent.pointerEnter(cell("10월 24일 토 09:30 ~ 10:00"))
    fireEvent.pointerEnter(cell("10월 24일 토 10:00 ~ 10:30"))
    fireEvent.pointerUp(window)
    // 끝난 뒤에는 지나가도 바뀌지 않는다
    fireEvent.pointerEnter(cell("10월 25일 일 09:00 ~ 09:30"))

    expect(onChange).toHaveBeenLastCalledWith([SLOT_0900, SLOT_0930, SLOT_1000])
    expect(cell("10월 25일 일 09:00 ~ 09:30")).toHaveAttribute(
      "aria-pressed",
      "false",
    )
  })

  it("마우스가 빨라 중간 칸을 건너뛰어도 사이 칸을 채운다", () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    fireEvent.pointerDown(cell("10월 24일 토 09:00 ~ 09:30"))
    fireEvent.pointerEnter(cell("10월 24일 토 10:00 ~ 10:30"))
    fireEvent.pointerUp(window)

    expect(onChange).toHaveBeenLastCalledWith([SLOT_0900, SLOT_0930, SLOT_1000])
  })

  it("다른 칸에서 끌기를 끝내도 다음 키보드 선택이 무시되지 않는다", () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(<Controlled onChange={onChange} />)

      // 다른 칸에서 손을 떼면 칸에 click이 오지 않는다
      fireEvent.pointerDown(cell("10월 24일 토 09:00 ~ 09:30"), { button: 0 })
      fireEvent.pointerEnter(cell("10월 24일 토 09:30 ~ 10:00"))
      fireEvent.pointerUp(window)
      act(() => {
        vi.runAllTimers()
      })

      // 키보드 Enter·Space는 pointerdown 없이 click만 보낸다
      fireEvent.click(cell("10월 25일 일 09:00 ~ 09:30"))

      expect(onChange).toHaveBeenLastCalledWith([
        SLOT_0900,
        SLOT_0930,
        SLOT_NEXT,
      ])
    } finally {
      vi.useRealTimers()
    }
  })

  it("켜져 있는 칸에서 끌기 시작하면 지나간 칸을 끈다", () => {
    const onChange = vi.fn()
    render(
      <Controlled
        initial={[SLOT_0900, SLOT_0930, SLOT_1000]}
        onChange={onChange}
      />,
    )

    fireEvent.pointerDown(cell("10월 24일 토 09:30 ~ 10:00"), { button: 0 })
    fireEvent.pointerEnter(cell("10월 24일 토 10:00 ~ 10:30"))
    fireEvent.pointerUp(window)

    expect(onChange).toHaveBeenLastCalledWith([SLOT_0900])
  })

  it("고른 값은 시간순으로 내보낸다", () => {
    const onChange = vi.fn()
    render(<Controlled initial={[SLOT_1000]} onChange={onChange} />)

    fireEvent.click(cell("10월 25일 일 09:00 ~ 09:30"))
    fireEvent.click(cell("10월 24일 토 09:00 ~ 09:30"))

    expect(onChange).toHaveBeenLastCalledWith([SLOT_0900, SLOT_1000, SLOT_NEXT])
  })

  it("면접 칸이 아닌 시간은 고를 수 없다", () => {
    render(<Controlled />)

    expect(
      screen.queryByRole("button", { name: "10월 25일 일 09:30 ~ 10:00" }),
    ).not.toBeInTheDocument()
    // 22행 x 2열 중 면접 칸 4개만 버튼이다
    expect(screen.getAllByRole("button")).toHaveLength(4)
  })

  it("방향키로 칸을 옮긴다", () => {
    render(<Controlled />)

    const first = cell("10월 24일 토 09:00 ~ 09:30")
    act(() => first.focus())
    fireEvent.keyDown(first, { key: "ArrowDown" })
    expect(cell("10월 24일 토 09:30 ~ 10:00")).toHaveFocus()

    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowRight" })
    // 25일 09:30은 면접 칸이 아니라서 25일에서 가장 가까운 09:00으로 간다
    expect(cell("10월 25일 일 09:00 ~ 09:30")).toHaveFocus()

    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowRight" })
    expect(cell("10월 25일 일 09:00 ~ 09:30")).toHaveFocus()
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowLeft" })
    expect(cell("10월 24일 토 09:00 ~ 09:30")).toHaveFocus()
  })

  it("행과 열이 모두 다른 칸에도 방향키로 닿는다", () => {
    render(
      <InterviewScheduleSelector
        onValueChange={() => {}}
        slots={[SLOT_0900, "2026-10-25T10:00:00+09:00"]}
        value={[]}
      />,
    )

    const first = cell("10월 24일 토 09:00 ~ 09:30")
    const second = cell("10월 25일 일 10:00 ~ 10:30")
    act(() => first.focus())
    fireEvent.keyDown(first, { key: "ArrowRight" })
    expect(second).toHaveFocus()
    fireEvent.keyDown(second, { key: "ArrowLeft" })
    expect(first).toHaveFocus()
  })

  it("Tab이 멈추는 칸은 하나다", () => {
    render(<Controlled />)

    const stops = screen
      .getAllByRole("button")
      .filter((button) => button.tabIndex === 0)
    expect(stops).toHaveLength(1)
  })

  it("disabled면 칸이 버튼이 아니다", () => {
    render(
      <InterviewScheduleSelector disabled slots={SLOTS} value={[SLOT_0900]} />,
    )

    expect(screen.queryAllByRole("button")).toHaveLength(0)
  })

  it("면접 일정이 없으면 안내 문구를 보여 준다", () => {
    render(<InterviewScheduleSelector slots={[]} value={[]} />)

    expect(screen.getByText(EMPTY_SCHEDULE_MESSAGE)).toBeInTheDocument()
  })
})

describe("InterviewScheduleSelector 읽기 전용", () => {
  it("버튼 없이 고른 칸만 선택함으로 읽힌다", () => {
    const onChange = vi.fn()
    render(
      <InterviewScheduleSelector
        onValueChange={onChange}
        readOnly
        slots={SLOTS}
        value={[SLOT_0930]}
      />,
    )

    expect(screen.queryAllByRole("button")).toHaveLength(0)
    expect(screen.getAllByText("선택함")).toHaveLength(1)

    const row = screen.getByRole("row", { name: /09:30 ~ 10:00/ })
    expect(within(row).getByText("선택함")).toBeInTheDocument()

    fireEvent.pointerDown(row, { button: 0 })
    fireEvent.click(row)
    expect(onChange).not.toHaveBeenCalled()
  })

  it("날짜와 시간을 표 머리글로 읽는다", () => {
    render(<InterviewScheduleSelector readOnly slots={SLOTS} value={[]} />)

    expect(
      screen.getByRole("columnheader", { name: "10월 24일 토" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("rowheader", { name: "09:00 ~ 09:30" }),
    ).toBeInTheDocument()
  })
})
