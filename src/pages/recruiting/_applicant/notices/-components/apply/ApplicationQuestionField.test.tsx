import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useState } from "react"
import { beforeAll, describe, expect, it, vi } from "vitest"

import { type ApplicationAnswerDraft } from "@/api/application.types"
import {
  type QuestionType,
  type RecruitingApplicationFormV2Question,
} from "@/api/applicationForm.types"

import {
  ApplicationQuestionField,
  FILE_REJECT_MESSAGE,
  FILE_UPLOAD_FAILED_MESSAGE,
} from "./ApplicationQuestionField"

function makeQuestion(
  type: QuestionType,
  overrides: Partial<RecruitingApplicationFormV2Question> = {},
): RecruitingApplicationFormV2Question {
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
  question: RecruitingApplicationFormV2Question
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
