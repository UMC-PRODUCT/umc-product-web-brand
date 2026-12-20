import { act, fireEvent, render, screen } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { useState } from "react"
import { beforeAll, describe, expect, it, vi } from "vitest"

import {
  type ApplicationAnswerDraft,
  type ApplyFormQuestion,
} from "@/api/application.types"

import { ApplicationQuestionField } from "./ApplicationQuestionField"
import { PORTFOLIO_INVALID_MESSAGE } from "./PortfolioField"

const QUESTION: ApplyFormQuestion = {
  questionId: "q1",
  title: "포트폴리오",
  description: null,
  type: "PORTFOLIO",
  required: true,
  orderNo: "0",
  options: [],
}

function Harness({
  onChange,
  onUploadFile,
  readOnly,
  invalid,
  initial,
}: {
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
        invalid={invalid}
        number="01"
        onAnswerChange={(next) => {
          setAnswer(next)
          onChange?.(next)
        }}
        onUploadFile={onUploadFile}
        question={QUESTION}
        readOnly={readOnly}
      />
      <button type="button">바깥 버튼</button>
    </ToastProvider>
  )
}

beforeAll(() => {
  if (!("PointerEvent" in window)) {
    Object.defineProperty(window, "PointerEvent", {
      configurable: true,
      value: MouseEvent,
    })
  }
})

const input = () => screen.getByRole("textbox")
const clip = () => document.querySelector(".umc-form-attachment-field__clip")
const link = () => document.querySelector("a.umc-form-attachment-field__name")

function type(value: string) {
  fireEvent.focus(input())
  fireEvent.change(input(), { target: { value } })
}

describe("PortfolioField", () => {
  it("글자만 있으면 클립 아이콘 없이 입력 칸으로 남고 첨부로 보지 않는다", () => {
    render(<Harness />)

    type("내 포트폴리오")
    fireEvent.blur(input(), { relatedTarget: screen.getByText("바깥 버튼") })

    expect(input()).toHaveValue("내 포트폴리오")
    expect(clip()).toBeNull()
    expect(link()).toBeNull()
  })

  it("링크를 입력하는 동안은 입력 칸이고 필드를 나가면 첨부한 링크로 바뀐다", () => {
    render(<Harness />)

    type("github.com/umc")
    expect(input()).toBeInTheDocument()
    expect(clip()).toBeNull()

    fireEvent.blur(input(), { relatedTarget: screen.getByText("바깥 버튼") })

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
    expect(clip()).not.toBeNull()
    const anchor = link()
    expect(anchor).toHaveTextContent("github.com/umc")
    expect(anchor).toHaveAttribute("href", "https://github.com/umc")
    expect(anchor).toHaveAttribute("target", "_blank")
    expect(anchor).toHaveAttribute("rel", "noopener noreferrer")
  })

  it("필드 안에서 포커스가 옮겨 가는 동안은 바꾸지 않는다", () => {
    render(<Harness />)
    type("https://a.b")

    fireEvent.blur(input(), {
      relatedTarget: screen.getByRole("button", { name: "삭제" }),
    })

    expect(input()).toBeInTheDocument()
  })

  it("Enter를 누르면 첨부한 링크로 바꾸고 포커스를 body로 떨어뜨리지 않는다", () => {
    render(<Harness />)
    type("https://a.b/x")

    fireEvent.keyDown(input(), { key: "Enter" })

    expect(link()).toHaveAttribute("href", "https://a.b/x")
    expect(document.activeElement).not.toBe(document.body)
    expect(document.activeElement?.contains(link())).toBe(true)
  })

  it("한글 조합 중의 Enter는 첨부하지 않는다", () => {
    render(<Harness />)
    type("https://a.b/x")

    fireEvent.keyDown(input(), { key: "Enter", isComposing: true })
    fireEvent.keyDown(input(), { key: "Enter", keyCode: 229 })

    expect(input()).toBeInTheDocument()
    expect(link()).toBeNull()
  })

  it("Enter를 꾹 눌러 반복되는 입력은 무시한다", () => {
    render(<Harness />)
    type("https://a.b/x")

    fireEvent.keyDown(input(), { key: "Enter", repeat: true })

    expect(input()).toBeInTheDocument()
  })

  it("바깥을 누르면 포커스가 없던 경우에도 첨부한 링크로 바꾼다", () => {
    render(<Harness />)
    type("https://a.b/x")

    fireEvent.pointerDown(screen.getByText("바깥 버튼"))

    expect(link()).toHaveAttribute("href", "https://a.b/x")
  })

  it("글을 쓴 뒤 바로 삭제를 눌러도 첫 클릭에 지운다 (Safari처럼 relatedTarget이 null)", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    type("https://a.b/x")
    const remove = screen.getByRole("button", { name: "삭제" })

    fireEvent.pointerDown(remove)
    fireEvent.blur(input(), { relatedTarget: null })
    // 포인터를 누른 사이에 입력 칸을 첨부한 링크로 바꾸지 않아 누른 버튼이 그대로 있다
    expect(remove.isConnected).toBe(true)
    expect(link()).toBeNull()
    fireEvent.pointerUp(remove)
    fireEvent.click(remove)

    expect(onChange).toHaveBeenLastCalledWith({ text: "" })
    expect(input()).toHaveValue("")
  })

  it("삭제를 눌러 입력 칸이 비워진 뒤에는 링크로 바뀌지 않는다", () => {
    render(<Harness />)
    type("https://a.b/x")
    const remove = screen.getByRole("button", { name: "삭제" })

    fireEvent.pointerDown(remove)
    fireEvent.blur(input(), { relatedTarget: null })
    fireEvent.pointerUp(remove)
    fireEvent.click(remove)
    fireEvent.pointerDown(screen.getByText("바깥 버튼"))

    expect(input()).toBeInTheDocument()
    expect(link()).toBeNull()
  })

  it("첨부한 링크의 삭제는 글을 비우고 입력 칸에 포커스를 준다", () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    type("github.com/umc")
    fireEvent.pointerDown(screen.getByText("바깥 버튼"))

    fireEvent.click(screen.getByRole("button", { name: "삭제" }))

    expect(onChange).toHaveBeenLastCalledWith({ text: "" })
    expect(input()).toHaveValue("")
    expect(input()).toHaveFocus()
    expect(clip()).toBeNull()
  })

  it("링크를 지운 뒤 같은 글을 다시 써도 쓰는 동안은 입력 칸이다", () => {
    render(<Harness />)
    type("github.com/umc")
    fireEvent.pointerDown(screen.getByText("바깥 버튼"))
    fireEvent.click(screen.getByRole("button", { name: "삭제" }))

    fireEvent.change(input(), { target: { value: "github.com/umc" } })

    expect(input()).toBeInTheDocument()
    expect(link()).toBeNull()
  })

  it("링크가 아닌 글을 남기고 나가면 안내하고, 다시 입력하면 안내를 지운다", () => {
    render(<Harness />)
    type("1234")

    expect(screen.queryByText(PORTFOLIO_INVALID_MESSAGE)).toBeNull()

    fireEvent.blur(input(), { relatedTarget: screen.getByText("바깥 버튼") })

    expect(screen.getByText(PORTFOLIO_INVALID_MESSAGE)).toBeInTheDocument()
    expect(input()).toHaveAttribute("aria-invalid", "true")

    fireEvent.focus(input())
    expect(screen.queryByText(PORTFOLIO_INVALID_MESSAGE)).toBeNull()

    fireEvent.blur(input(), { relatedTarget: screen.getByText("바깥 버튼") })
    expect(screen.getByText(PORTFOLIO_INVALID_MESSAGE)).toBeInTheDocument()

    fireEvent.change(input(), { target: { value: "12345" } })
    expect(screen.queryByText(PORTFOLIO_INVALID_MESSAGE)).toBeNull()
  })

  it("비어 있는 채로 나가면 안내하지 않는다", () => {
    render(<Harness />)
    fireEvent.focus(input())

    fireEvent.blur(input(), { relatedTarget: screen.getByText("바깥 버튼") })

    expect(screen.queryByText(PORTFOLIO_INVALID_MESSAGE)).toBeNull()
  })

  it("링크가 아닌 글에 Enter를 눌러도 첨부하지 않고 안내한다", () => {
    render(<Harness />)
    type("resume.pdf")

    fireEvent.keyDown(input(), { key: "Enter" })

    expect(input()).toBeInTheDocument()
    expect(screen.getByText(PORTFOLIO_INVALID_MESSAGE)).toBeInTheDocument()
  })

  it("필수 강조로 글이 있는 채 들어오면 입력 중이 아닐 때 안내한다", () => {
    render(<Harness initial={{ text: "포트폴리오" }} invalid />)

    expect(screen.getByText(PORTFOLIO_INVALID_MESSAGE)).toBeInTheDocument()
  })

  it("비어 있는 필수 강조에는 안내 문구를 붙이지 않는다", () => {
    render(<Harness invalid />)

    expect(input()).toHaveAttribute("aria-invalid", "true")
    expect(screen.queryByText(PORTFOLIO_INVALID_MESSAGE)).toBeNull()
  })

  it("단계를 다녀와 링크가 이미 있으면 첨부한 링크로 시작한다", () => {
    render(<Harness initial={{ text: "https://a.b/x" }} />)

    expect(link()).toHaveAttribute("href", "https://a.b/x")
    expect(clip()).not.toBeNull()
  })

  it("읽기 전용이면 링크는 삭제 버튼 없이 첨부한 모습이고 글자는 입력 칸이다", () => {
    const { unmount } = render(
      <Harness initial={{ text: "github.com/umc" }} readOnly />,
    )

    expect(link()).toHaveAttribute("href", "https://github.com/umc")
    expect(screen.queryByRole("button", { name: "삭제" })).toBeNull()
    unmount()

    render(<Harness initial={{ text: "포트폴리오" }} readOnly />)

    expect(input()).toHaveValue("포트폴리오")
    expect(input()).toHaveAttribute("readonly")
    expect(clip()).toBeNull()
  })

  it("파일을 올리면 파일 이름과 클립 아이콘을 보여 주고 삭제하면 입력 칸이 돌아온다", async () => {
    const onChange = vi.fn()
    const onUploadFile = vi
      .fn()
      .mockResolvedValue({ fileId: "f1", name: "portfolio.pdf" })
    const { container } = render(
      <Harness onChange={onChange} onUploadFile={onUploadFile} />,
    )
    type("github.com/umc")

    const fileInput = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement
    await act(async () => {
      fireEvent.change(fileInput, {
        target: {
          files: [
            new File(["x"], "portfolio.pdf", { type: "application/pdf" }),
          ],
        },
      })
    })

    expect(await screen.findByText("portfolio.pdf")).toBeInTheDocument()
    expect(clip()).not.toBeNull()
    // 링크와 파일은 함께 두지 않는다
    expect(onChange).toHaveBeenLastCalledWith({
      text: undefined,
      files: [{ fileId: "f1", name: "portfolio.pdf" }],
    })

    fireEvent.click(screen.getByRole("button", { name: "삭제" }))

    expect(onChange).toHaveBeenLastCalledWith({
      text: undefined,
      files: [],
    })
    expect(input()).toHaveValue("")
    expect(clip()).toBeNull()
  })
})
