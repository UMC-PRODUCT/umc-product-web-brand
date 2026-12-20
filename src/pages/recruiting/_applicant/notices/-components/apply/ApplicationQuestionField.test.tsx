import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { useState } from "react"
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import {
  type ApplicationAnswerDraft,
  type ApplyFormQuestion,
  type ApplyQuestionType,
} from "@/api/application.types"

import {
  ApplicationQuestionField,
  FILE_REJECT_MESSAGE,
  FILE_UPLOAD_FAILED_MESSAGE,
  FUTURE_DATE_TOAST_MESSAGE,
} from "./ApplicationQuestionField"
import { focusQuestion } from "./questionFocus"

function makeQuestion(
  type: ApplyQuestionType,
  overrides: Partial<ApplyFormQuestion> = {},
): ApplyFormQuestion {
  return {
    questionId: "q1",
    title: "문항 제목",
    description: null,
    type,
    required: true,
    orderNo: "0",
    options: [
      { optionId: "o1", content: "첫째", orderNo: "0", isOther: false },
      { optionId: "o2", content: "둘째", orderNo: "1", isOther: false },
    ],
    ...overrides,
  }
}

function Harness({
  question,
  onChange,
  onUploadFile,
  readOnly,
  invalid,
  initial,
}: {
  question: ApplyFormQuestion
  onChange?: (answer: ApplicationAnswerDraft) => void
  onUploadFile?: (file: File) => Promise<{ fileId: string; name: string }>
  readOnly?: boolean
  invalid?: boolean
  initial?: ApplicationAnswerDraft
}) {
  const [answer, setAnswer] = useState<ApplicationAnswerDraft | undefined>(
    initial,
  )
  return (
    <ToastProvider>
      <ApplicationQuestionField
        answer={answer}
        interviewSlots={["2026-10-24T09:00:00+09:00"]}
        invalid={invalid}
        number="01"
        onAnswerChange={(next) => {
          setAnswer(next)
          onChange?.(next)
        }}
        onUploadFile={onUploadFile}
        question={question}
        readOnly={readOnly}
      />
    </ToastProvider>
  )
}

// jsdom에는 PointerEvent가 없어 디자인 시스템의 선택 입력(Base UI)이 클릭을 처리하지 못한다
beforeAll(() => {
  if (!("PointerEvent" in window)) {
    Object.defineProperty(window, "PointerEvent", {
      configurable: true,
      value: MouseEvent,
    })
  }
})

describe("ApplicationQuestionField", () => {
  it("번호와 제목, 필수 표시, 여러 줄 설명을 그린다", () => {
    render(
      <Harness
        question={makeQuestion("SHORT_TEXT", {
          description: "첫 줄\n둘째 줄",
        })}
      />,
    )

    expect(screen.getByText("01")).toBeInTheDocument()
    expect(screen.getByText("문항 제목")).toBeInTheDocument()
    expect(screen.getByText(/첫 줄/)).toBeInTheDocument()
  })

  it("단답은 입력한 글자를 text로 올린다", () => {
    const onChange = vi.fn()
    render(
      <Harness onChange={onChange} question={makeQuestion("SHORT_TEXT")} />,
    )

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "안녕" } })

    expect(onChange).toHaveBeenLastCalledWith({ text: "안녕" })
  })

  it("장문은 글자 수를 보여 준다", () => {
    render(<Harness question={makeQuestion("LONG_TEXT")} />)

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "다섯글자요" },
    })

    expect(screen.getByText("5자")).toBeInTheDocument()
  })

  it("최대 글자 수가 있으면 입력 칸 안에 글자 수를 보여 주고 N자는 숨긴다", () => {
    render(<Harness question={makeQuestion("LONG_TEXT", { maxLength: 500 })} />)

    expect(screen.getByText("0/500")).toBeInTheDocument()

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "다섯글자요" },
    })

    expect(screen.getByText("5/500")).toBeInTheDocument()
    expect(screen.queryByText("5자")).not.toBeInTheDocument()
    expect(screen.getByRole("textbox")).toHaveAttribute("maxlength", "500")
  })

  it("최대 글자 수가 없는 장문에는 글자 수 칸이 없다", () => {
    render(<Harness question={makeQuestion("LONG_TEXT")} />)

    expect(screen.queryByText(/^\d+\/\d+$/)).not.toBeInTheDocument()
    expect(screen.getByRole("textbox")).not.toHaveAttribute("maxlength")
  })

  it("읽기 전용 장문은 최대 글자 수가 있어도 글자 수를 숨긴다", () => {
    render(
      <Harness
        initial={{ text: "저장된 답" }}
        question={makeQuestion("LONG_TEXT", { maxLength: 500 })}
        readOnly
      />,
    )

    expect(screen.queryByText("5/500")).not.toBeInTheDocument()
    expect(screen.queryByText("5자")).not.toBeInTheDocument()
  })

  it("단일 선택은 고른 선택지 id 하나를 올린다", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} question={makeQuestion("RADIO")} />)

    fireEvent.click(screen.getByRole("radio", { name: "둘째" }))

    expect(onChange).toHaveBeenLastCalledWith({ optionIds: ["o2"] })
  })

  it("복수 선택은 고른 선택지 id 목록을 올린다", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} question={makeQuestion("CHECKBOX")} />)

    fireEvent.click(screen.getByRole("checkbox", { name: "첫째" }))
    fireEvent.click(screen.getByRole("checkbox", { name: "둘째" }))

    expect(onChange).toHaveBeenLastCalledWith({ optionIds: ["o1", "o2"] })
  })

  it("면접 일정은 InterviewScheduleSelector로 times를 올린다", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} question={makeQuestion("SCHEDULE")} />)

    fireEvent.click(screen.getByRole("button", { name: /09:00 ~ 09:30/ }))

    expect(onChange).toHaveBeenLastCalledWith({
      times: ["2026-10-24T09:00:00+09:00"],
    })
  })

  it("읽기 전용이면 입력할 수 없다", () => {
    render(
      <Harness
        initial={{ text: "저장된 답" }}
        question={makeQuestion("SHORT_TEXT")}
        readOnly
      />,
    )

    expect(screen.getByRole("textbox")).toHaveAttribute("readonly")
    expect(screen.getByRole("textbox")).toHaveValue("저장된 답")
  })

  it("읽기 전용 장문은 입력할 수 없고 글자 수를 숨긴다", () => {
    render(
      <Harness
        initial={{ text: "저장된 답" }}
        question={makeQuestion("LONG_TEXT")}
        readOnly
      />,
    )

    expect(screen.getByRole("textbox")).toHaveAttribute("readonly")
    expect(screen.queryByText("5자")).not.toBeInTheDocument()
  })

  it.each([
    ["RADIO", "radio"],
    ["CHECKBOX", "checkbox"],
  ] as const)("읽기 전용 %s는 선택을 바꾸지 않는다", (type, role) => {
    const onChange = vi.fn()
    render(
      <Harness
        initial={{ optionIds: ["o1"] }}
        onChange={onChange}
        question={makeQuestion(type)}
        readOnly
      />,
    )

    fireEvent.click(screen.getByRole(role, { name: "둘째" }))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole(role, { name: "첫째" })).toBeChecked()
  })

  it("포트폴리오는 링크를 text로 올린다", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} question={makeQuestion("PORTFOLIO")} />)

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "https://example.com/portfolio" },
    })

    expect(onChange).toHaveBeenLastCalledWith({
      text: "https://example.com/portfolio",
    })
  })

  it("파일을 올리면 파일 이름을 보여 주고 삭제하면 비운다", async () => {
    const onChange = vi.fn()
    const onUploadFile = vi
      .fn()
      .mockResolvedValue({ fileId: "f1", name: "portfolio.pdf" })
    const { container } = render(
      <Harness
        onChange={onChange}
        onUploadFile={onUploadFile}
        question={makeQuestion("FILE")}
      />,
    )

    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement
    const file = new File(["x"], "portfolio.pdf", { type: "application/pdf" })
    fireEvent.change(input, { target: { files: [file] } })

    expect(await screen.findByText("portfolio.pdf")).toBeInTheDocument()
    expect(onChange).toHaveBeenLastCalledWith({
      text: undefined,
      files: [{ fileId: "f1", name: "portfolio.pdf" }],
    })

    fireEvent.click(screen.getByRole("button", { name: "삭제" }))
    expect(onChange).toHaveBeenLastCalledWith({
      text: undefined,
      files: [],
    })
  })

  it("PDF가 아닌 파일은 올리지 않고 안내한다", async () => {
    const onUploadFile = vi.fn()
    const { container } = render(
      <Harness onUploadFile={onUploadFile} question={makeQuestion("FILE")} />,
    )

    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement
    fireEvent.change(input, {
      target: { files: [new File(["x"], "a.png", { type: "image/png" })] },
    })

    expect(await screen.findByText(FILE_REJECT_MESSAGE)).toBeInTheDocument()
    expect(onUploadFile).not.toHaveBeenCalled()
  })

  it.each([
    { name: "10MB", size: 10 * 1024 * 1024, accepted: true },
    { name: "10MB 초과", size: 10 * 1024 * 1024 + 1, accepted: false },
  ])("$name PDF를 올릴 수 있는지: $accepted", async ({ size, accepted }) => {
    const onUploadFile = vi
      .fn()
      .mockResolvedValue({ fileId: "f1", name: "a.pdf" })
    const { container } = render(
      <Harness
        onUploadFile={onUploadFile}
        question={makeQuestion("PORTFOLIO")}
      />,
    )
    const file = new File(["x"], "a.pdf", { type: "application/pdf" })
    Object.defineProperty(file, "size", { value: size })

    fireEvent.change(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      { target: { files: [file] } },
    )

    expect(
      await screen.findByText(accepted ? "a.pdf" : FILE_REJECT_MESSAGE),
    ).toBeInTheDocument()
    expect(onUploadFile).toHaveBeenCalledTimes(accepted ? 1 : 0)
  })

  it("거절된 파일 안내는 링크를 입력하면 사라진다", async () => {
    const { container } = render(
      <Harness onUploadFile={vi.fn()} question={makeQuestion("PORTFOLIO")} />,
    )
    fireEvent.change(
      container.querySelector('input[type="file"]') as HTMLInputElement,
      { target: { files: [new File(["x"], "a.png", { type: "image/png" })] } },
    )
    expect(await screen.findByText(FILE_REJECT_MESSAGE)).toBeInTheDocument()

    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "https://example.com/portfolio" },
    })

    expect(screen.queryByText(FILE_REJECT_MESSAGE)).not.toBeInTheDocument()
  })

  it("업로드가 실패하면 안내한다", async () => {
    const onUploadFile = vi.fn().mockRejectedValue(new Error("fail"))
    const { container } = render(
      <Harness onUploadFile={onUploadFile} question={makeQuestion("FILE")} />,
    )

    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement
    fireEvent.change(input, {
      target: {
        files: [new File(["x"], "a.pdf", { type: "application/pdf" })],
      },
    })

    await waitFor(() =>
      expect(screen.getByText(FILE_UPLOAD_FAILED_MESSAGE)).toBeInTheDocument(),
    )
  })
})

describe("ApplicationQuestionField 날짜 문항", () => {
  // 오늘을 2026-12-19로 고정한다
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 11, 19, 12, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const dateQuestion = () =>
    makeQuestion("DATE", { title: "생년월일", options: [] })
  const dateInput = () => screen.getByRole("textbox", { name: "생년월일" })

  it("입력한 날짜를 text로 올리고 생년월일 자동 완성 힌트를 단다", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} question={dateQuestion()} />)

    fireEvent.change(dateInput(), { target: { value: "20041220" } })

    expect(onChange).toHaveBeenLastCalledWith({ text: "2004-12-20" })
    expect(dateInput()).toHaveValue("2004-12-20")
    expect(dateInput()).toHaveAttribute("autocomplete", "bday")
  })

  it("캘린더에서 고른 날짜를 text로 올린다", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} question={dateQuestion()} />)

    fireEvent.click(screen.getByRole("button", { name: "캘린더 열기" }))
    fireEvent.click(screen.getByRole("button", { name: /^2026년 12월 15일/ }))

    expect(onChange).toHaveBeenLastCalledWith({ text: "2026-12-15" })
  })

  it("미래 날짜를 고르면 오류 토스트를 띄우고 값은 그대로 둔다", async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} question={dateQuestion()} />)

    fireEvent.click(screen.getByRole("button", { name: "캘린더 열기" }))
    fireEvent.click(screen.getByRole("button", { name: /^2026년 12월 25일/ }))

    // 토스트는 화면 낭독용 영역에도 같은 문구를 한 번 더 둔다
    expect(
      (await screen.findAllByText(FUTURE_DATE_TOAST_MESSAGE)).length,
    ).toBeGreaterThan(0)
    expect(onChange).not.toHaveBeenCalled()
    expect(dateInput()).toHaveValue("")
  })

  it("미래 날짜를 끝까지 입력해도 토스트를 띄우고 글자는 남긴다", async () => {
    render(<Harness question={dateQuestion()} />)

    fireEvent.change(dateInput(), { target: { value: "2027-01-01" } })

    // 토스트는 화면 낭독용 영역에도 같은 문구를 한 번 더 둔다
    expect(
      (await screen.findAllByText(FUTURE_DATE_TOAST_MESSAGE)).length,
    ).toBeGreaterThan(0)
    expect(dateInput()).toHaveValue("2027-01-01")
  })

  it("읽기 전용이면 캘린더 버튼이 없다", () => {
    render(
      <Harness
        initial={{ text: "2004-12-20" }}
        question={dateQuestion()}
        readOnly
      />,
    )

    expect(dateInput()).toHaveAttribute("readonly")
    expect(
      screen.queryByRole("button", { name: "캘린더 열기" }),
    ).not.toBeInTheDocument()
  })

  it("필수 미응답 강조를 입력 칸에 보여 준다", () => {
    render(<Harness invalid question={dateQuestion()} />)

    expect(dateInput()).toHaveAttribute("aria-invalid", "true")
  })

  it("확인하기가 쓰는 focusQuestion이 날짜 입력 칸에 포커스를 준다", () => {
    render(<Harness question={dateQuestion()} />)

    expect(focusQuestion("q1")).toBe(true)

    expect(dateInput()).toHaveFocus()
  })
})
