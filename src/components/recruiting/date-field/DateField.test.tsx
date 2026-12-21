import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  CALENDAR_BUTTON_LABEL,
  CALENDAR_DIALOG_LABEL,
  DateField,
} from "./DateField"

function Controlled({
  initial = "",
  onFutureDate,
  onChange,
  ...rest
}: {
  initial?: string
  onFutureDate?: () => void
  onChange?: (value: string) => void
  readOnly?: boolean
  disabled?: boolean
  invalid?: boolean
}) {
  const [value, setValue] = useState(initial)
  return (
    <DateField
      aria-label="생년월일"
      onFutureDate={onFutureDate}
      onValueChange={(next) => {
        setValue(next)
        onChange?.(next)
      }}
      value={value}
      {...rest}
    />
  )
}

const input = () => screen.getByRole("textbox", { name: "생년월일" })
const calendarButton = () =>
  screen.getByRole("button", { name: CALENDAR_BUTTON_LABEL })

// Radix는 열린 직후 한 틱 뒤에 바깥 클릭 감지를 걸고, 닫힌 뒤 포커스도 한 틱 뒤에 돌려 준다
const nextTick = () =>
  act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
  })

function type(text: string) {
  fireEvent.change(input(), { target: { value: text } })
}

describe("DateField", () => {
  beforeEach(() => {
    // 오늘을 2026-12-19로 고정한다. 타이머는 건드리지 않고 Date만 바꾼다
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 11, 19, 12, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("숫자만 쳐도 YYYY-MM-DD로 맞춘다", () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    type("20041")
    expect(onChange).toHaveBeenLastCalledWith("2004-1")
    type("20041220")
    expect(onChange).toHaveBeenLastCalledWith("2004-12-20")
    expect(input()).toHaveValue("2004-12-20")
  })

  it("가운데 숫자를 지우고 다시 쳐도 커서가 제자리에 있다", async () => {
    render(<Controlled initial="2004-12-20" />)
    const field = input() as HTMLInputElement
    field.focus()

    // 연도 끝자리 "4"를 지운 상태
    fireEvent.change(field, {
      target: { value: "200-12-20", selectionStart: 3, selectionEnd: 3 },
    })
    await nextTick()
    expect(field.selectionStart).toBe(3)

    // 그 자리에 "5"를 친 상태
    fireEvent.change(field, {
      target: {
        value: "2005-12-20".replace("-", ""),
        selectionStart: 4,
        selectionEnd: 4,
      },
    })
    await nextTick()
    expect(field).toHaveValue("2005-12-20")
    expect(field.selectionStart).toBe(4)
  })

  it("붙여넣은 글자의 구분 기호를 정리한다", () => {
    render(<Controlled />)

    type("2004.12.20")

    expect(input()).toHaveValue("2004-12-20")
  })

  it("자리 안내 문구와 숫자 키패드, 자동 완성 힌트를 쓴다", () => {
    render(<DateField autoComplete="bday" onValueChange={vi.fn()} value="" />)

    const field = screen.getByPlaceholderText("YYYY-MM-DD")
    expect(field).toHaveAttribute("inputmode", "numeric")
    expect(field).toHaveAttribute("autocomplete", "bday")
  })

  describe("캘린더", () => {
    it("버튼을 누르면 입력한 날짜의 달이 열린다", () => {
      render(<Controlled initial="2004-12-20" />)

      fireEvent.click(calendarButton())

      const dialog = screen.getByRole("dialog", { name: CALENDAR_DIALOG_LABEL })
      expect(within(dialog).getByText("2004년")).toBeInTheDocument()
      expect(
        within(dialog).getByRole("button", { name: /^2004년 12월 20일/ }),
      ).toBeInTheDocument()
    })

    it("날짜가 없으면 이번 달이 열린다", () => {
      render(<Controlled />)

      fireEvent.click(calendarButton())

      const dialog = screen.getByRole("dialog")
      expect(within(dialog).getByText("2026년")).toBeInTheDocument()
      expect(
        within(dialog).getByRole("button", { name: /^2026년 12월 19일/ }),
      ).toBeInTheDocument()
    })

    it("덜 쓴 날짜면 이번 달이 열린다", () => {
      render(<Controlled initial="2004-12" />)

      fireEvent.click(calendarButton())

      expect(
        within(screen.getByRole("dialog")).getByText("2026년"),
      ).toBeInTheDocument()
    })

    it("지난 날을 고르면 값을 넣고 닫은 뒤 캘린더 버튼으로 포커스를 돌린다", async () => {
      const onChange = vi.fn()
      render(<Controlled onChange={onChange} />)

      fireEvent.click(calendarButton())
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: /^2026년 12월 15일/,
        }),
      )

      expect(onChange).toHaveBeenLastCalledWith("2026-12-15")
      expect(input()).toHaveValue("2026-12-15")
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      await waitFor(() => expect(calendarButton()).toHaveFocus())
    })

    it("오늘도 고를 수 있다", () => {
      render(<Controlled />)

      fireEvent.click(calendarButton())
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: /^2026년 12월 19일/,
        }),
      )

      expect(input()).toHaveValue("2026-12-19")
    })

    it("미래 날을 고르면 값과 달력을 그대로 두고 알린다", () => {
      const onFutureDate = vi.fn()
      const onChange = vi.fn()
      render(
        <Controlled
          initial="2026-12-10"
          onChange={onChange}
          onFutureDate={onFutureDate}
        />,
      )

      fireEvent.click(calendarButton())
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: /^2026년 12월 25일/,
        }),
      )

      expect(onFutureDate).toHaveBeenCalledTimes(1)
      expect(onChange).not.toHaveBeenCalled()
      expect(input()).toHaveValue("2026-12-10")
      expect(screen.getByRole("dialog")).toBeInTheDocument()
    })

    it("다음 달 칸의 미래 날을 골라도 달이 넘어가지 않는다", () => {
      const onFutureDate = vi.fn()
      render(<Controlled initial="2026-12-10" onFutureDate={onFutureDate} />)

      fireEvent.click(calendarButton())
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: /^2027년 1월 1일/,
        }),
      )

      const dialog = screen.getByRole("dialog")
      expect(onFutureDate).toHaveBeenCalledTimes(1)
      expect(within(dialog).getByText("2026년")).toBeInTheDocument()
      expect(within(dialog).getByText("12월")).toBeInTheDocument()
    })

    it("1900년 이전 날은 고를 수 없다", () => {
      const onChange = vi.fn()
      render(<Controlled initial="1900-01-10" onChange={onChange} />)

      fireEvent.click(calendarButton())
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: /^1900년 1월 1일/,
        }),
      )
      expect(onChange).toHaveBeenLastCalledWith("1900-01-01")

      fireEvent.click(calendarButton())
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "이전 달",
        }),
      )
      fireEvent.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: /^1899년 12월 31일/,
        }),
      )
      expect(onChange).toHaveBeenCalledTimes(1)
      expect(input()).toHaveValue("1900-01-01")
    })

    it("바깥을 누르면 닫힌다", async () => {
      render(
        <>
          <button type="button">다른 곳</button>
          <Controlled />
        </>,
      )

      fireEvent.click(calendarButton())
      expect(screen.getByRole("dialog")).toBeInTheDocument()
      await nextTick()
      fireEvent.pointerDown(screen.getByRole("button", { name: "다른 곳" }))
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      )
    })

    it("Esc를 누르면 닫힌다", async () => {
      render(<Controlled />)

      fireEvent.click(calendarButton())
      fireEvent.keyDown(document.activeElement ?? document.body, {
        key: "Escape",
      })

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      await waitFor(() => expect(calendarButton()).toHaveFocus())
    })

    it("열어 둔 채 입력 칸을 눌러도 닫히지 않고, 날짜를 치면 달이 따라간다", () => {
      render(<Controlled />)

      fireEvent.click(calendarButton())
      fireEvent.click(input())
      expect(screen.getByRole("dialog")).toBeInTheDocument()

      type("2004-03-07")

      const dialog = screen.getByRole("dialog")
      expect(within(dialog).getByText("2004년")).toBeInTheDocument()
      expect(
        within(dialog).getByRole("button", { name: /^2004년 3월 7일/ }),
      ).toHaveAttribute("data-selected")
    })

    it("읽기 전용이면 캘린더 버튼은 비활성으로 보이고 팝업이 열리지 않으며 고칠 수 없다", () => {
      render(<Controlled initial="2004-12-20" readOnly />)

      expect(calendarButton()).toBeDisabled()
      fireEvent.click(calendarButton())
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      expect(input()).toHaveAttribute("readonly")
      expect(input()).toHaveValue("2004-12-20")
    })

    it("비활성이면 입력 칸과 캘린더 버튼이 모두 비활성이다", () => {
      render(<Controlled disabled />)

      expect(input()).toBeDisabled()
      expect(calendarButton()).toBeDisabled()
    })
  })

  describe("미래 날짜 입력", () => {
    it("미래 날짜를 다 쓰면 글자를 남기고 오류로 보이며 한 번 알린다", () => {
      const onFutureDate = vi.fn()
      const { rerender } = render(<Controlled onFutureDate={onFutureDate} />)

      type("2026-12-2")
      expect(onFutureDate).not.toHaveBeenCalled()
      type("2026-12-20")

      expect(input()).toHaveValue("2026-12-20")
      expect(input()).toHaveAttribute("aria-invalid", "true")
      expect(onFutureDate).toHaveBeenCalledTimes(1)

      // 다시 그려도 더 알리지 않는다
      rerender(<Controlled onFutureDate={onFutureDate} />)
      expect(onFutureDate).toHaveBeenCalledTimes(1)
    })

    it("오늘 날짜는 오류가 아니다", () => {
      const onFutureDate = vi.fn()
      render(<Controlled onFutureDate={onFutureDate} />)

      type("2026-12-19")

      expect(input()).not.toHaveAttribute("aria-invalid", "true")
      expect(onFutureDate).not.toHaveBeenCalled()
    })

    it("고쳐 쓴 새 미래 날짜는 다시 알린다", () => {
      const onFutureDate = vi.fn()
      render(<Controlled onFutureDate={onFutureDate} />)

      type("2027-01-01")
      type("2027-01-02")

      expect(onFutureDate).toHaveBeenCalledTimes(2)
    })

    it("숫자가 아닌 글자만 더한 입력은 다시 알리지 않는다", () => {
      const onFutureDate = vi.fn()
      render(<Controlled onFutureDate={onFutureDate} />)

      type("2027-01-01")
      type("2027-01-01a")

      expect(onFutureDate).toHaveBeenCalledTimes(1)
    })
  })

  describe("오류 표시", () => {
    it("없는 날짜는 오류로 보인다", () => {
      render(<Controlled />)

      type("2025-02-30")

      expect(input()).toHaveAttribute("aria-invalid", "true")
    })

    it("1900년 이전은 오류로 보인다", () => {
      render(<Controlled />)

      type("1800-01-01")

      expect(input()).toHaveAttribute("aria-invalid", "true")
    })

    it("덜 쓴 날짜는 칸을 벗어난 뒤에 오류로 보인다", () => {
      render(<Controlled />)

      type("2004-12")
      expect(input()).not.toHaveAttribute("aria-invalid", "true")
      fireEvent.blur(input())

      expect(input()).toHaveAttribute("aria-invalid", "true")
    })

    it("비어 있으면 벗어나도 오류가 아니다", () => {
      render(<Controlled />)

      fireEvent.blur(input())

      expect(input()).not.toHaveAttribute("aria-invalid", "true")
    })

    it("다시 입력하면 덜 쓴 날짜의 오류 표시가 풀린다", () => {
      render(<Controlled />)

      type("2004-12")
      fireEvent.blur(input())
      type("2004-12-2")

      expect(input()).not.toHaveAttribute("aria-invalid", "true")
    })

    it("바깥에서 받은 invalid를 따른다", () => {
      render(<Controlled invalid />)

      expect(input()).toHaveAttribute("aria-invalid", "true")
    })
  })
})
