import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { describe, expect, it, vi } from "vitest"

import {
  GENERATION_CREATE_FAILED_MESSAGE,
  GENERATION_SAVED_MESSAGE,
  GenerationInfoForm,
} from "./GenerationInfoForm"
import { GENERATION_ERROR, type GenerationFormValues } from "./generationForm"

const VALUES: GenerationFormValues = {
  generation: "11",
  startDate: "2026-03-01",
  startTime: "00:00",
  endDate: "2026-08-31",
  endTime: "23:59",
}

function renderForm(props: { canEdit?: boolean } = {}) {
  const onSave = vi.fn(async () => {})
  const onDelete = vi.fn(async () => {})
  render(
    <ToastProvider>
      <GenerationInfoForm
        canEdit
        initialValues={VALUES}
        lastGeneration="11"
        onDelete={onDelete}
        onSave={onSave}
        {...props}
      />
    </ToastProvider>,
  )
  return { onSave, onDelete }
}

const input = (name: string) => screen.getByRole("textbox", { name })
const type = (name: string, value: string) =>
  fireEvent.change(input(name), { target: { value } })

describe("GenerationInfoForm 권한", () => {
  it("편집 권한이면 기수 삭제, 초기화, 저장 버튼이 있다", () => {
    renderForm()

    expect(screen.getByRole("button", { name: "기수 삭제" })).toBeVisible()
    expect(screen.getByRole("button", { name: "초기화" })).toBeVisible()
    expect(screen.getByRole("button", { name: "저장" })).toBeVisible()
    expect(input("기수")).not.toHaveAttribute("readonly")
  })

  it("읽기 권한이면 버튼이 없고 모든 칸이 읽기 전용이다", () => {
    renderForm({ canEdit: false })

    expect(screen.queryByRole("button")).not.toBeInTheDocument()
    for (const name of [
      "기수",
      "시작 날짜",
      "시작 시간",
      "종료 날짜",
      "종료 시간",
      "활동 년도",
    ]) {
      expect(input(name)).toHaveAttribute("readonly")
    }
    // 값은 그대로 읽을 수 있다
    expect(input("시작 날짜")).toHaveValue("2026-03-01")
  })
})

describe("GenerationInfoForm 편집", () => {
  it("바꾼 내용이 없으면 초기화와 저장이 꺼져 있다", () => {
    renderForm()

    expect(screen.getByRole("button", { name: "초기화" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()

    type("기수", "12")
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled()

    fireEvent.click(screen.getByRole("button", { name: "초기화" }))
    expect(input("기수")).toHaveValue("11")
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()
  })

  it("숫자만 쳐도 날짜와 시간 형식을 맞추고, 활동 년도를 시작일에서 채운다", () => {
    renderForm()

    type("시작 날짜", "20270302")
    type("시작 시간", "0930")

    expect(input("시작 날짜")).toHaveValue("2027-03-02")
    expect(input("시작 시간")).toHaveValue("09:30")
    expect(input("활동 년도")).toHaveValue("2027")
  })

  it("다 찬 날짜의 중간을 고치면 그 자리만 바뀌고 커서가 제자리에 있다", () => {
    renderForm()
    const date = input("시작 날짜") as HTMLInputElement

    // 2026-|03-01에서 1을 친 상태를 만든다 (React 값 추적을 피해 원래 setter로 넣는다)
    const setValue = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )?.set
    setValue?.call(date, "2026-103-01")
    date.setSelectionRange(6, 6)
    fireEvent.input(date)

    expect(date).toHaveValue("2026-13-01")
    expect(date.selectionStart).toBe(6)
  })

  it("형식이 틀리면 저장 모달 대신 오류를 보여 준다", () => {
    const { onSave } = renderForm()

    type("종료 날짜", "2026023")
    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(input("종료 날짜")).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByText(GENERATION_ERROR.date)).toBeVisible()
    expect(onSave).not.toHaveBeenCalled()
  })

  it("종료가 시작보다 앞이면 시작과 종료 네 칸 모두 기간 오류로 보여 준다", () => {
    renderForm()

    type("종료 날짜", "20260201")
    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(screen.getByText(GENERATION_ERROR.period)).toBeVisible()
    for (const name of ["시작 날짜", "시작 시간", "종료 날짜", "종료 시간"]) {
      expect(input(name)).toHaveAttribute("aria-invalid", "true")
    }
  })

  it("오류 칸을 고치기 시작하면 다시 저장하기 전까지 오류를 지운다", () => {
    renderForm()

    type("종료 시간", "25")
    fireEvent.click(screen.getByRole("button", { name: "저장" }))
    expect(input("종료 시간")).toHaveAttribute("aria-invalid", "true")
    expect(screen.getByText(GENERATION_ERROR.time)).toBeVisible()

    // 아직 틀린 값이어도 고치는 중에는 기본 모양이다
    type("종료 시간", "2")
    expect(input("종료 시간")).not.toHaveAttribute("aria-invalid")
    expect(screen.queryByText(GENERATION_ERROR.time)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "저장" }))
    expect(input("종료 시간")).toHaveAttribute("aria-invalid", "true")
  })

  it("날짜와 시간 오류가 함께 있으면 칸마다 자기 오류 문구를 설명으로 잇는다", () => {
    renderForm()

    type("시작 날짜", "20260230")
    type("종료 시간", "2500")
    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(screen.getByText(GENERATION_ERROR.date)).toBeVisible()
    expect(screen.getByText(GENERATION_ERROR.time)).toBeVisible()
    expect(input("시작 날짜")).toHaveAccessibleDescription(
      GENERATION_ERROR.date,
    )
    expect(input("종료 시간")).toHaveAccessibleDescription(
      GENERATION_ERROR.time,
    )
    expect(input("종료 날짜")).not.toHaveAccessibleDescription()
  })

  it("빈칸이 있으면 칸만 오류로 표시하고 토스트로 알린다", async () => {
    renderForm()

    type("기수", "")
    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(input("기수")).toHaveAttribute("aria-invalid", "true")
    // 칸 아래는 원래 안내 문구를 그대로 둔다
    expect(screen.getByText("현재 마지막 기수는 11기예요.")).toBeVisible()
    // 토스트가 사라져도 화면 낭독기로 이유를 들을 수 있다
    expect(input("기수")).toHaveAccessibleDescription(
      `현재 마지막 기수는 11기예요. ${GENERATION_ERROR.required}`,
    )
    // 토스트는 화면 낭독기용 알림 영역에도 같은 문구를 넣어 보이는 문구만 찾는다
    expect(
      await screen.findByText(GENERATION_ERROR.required, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("저장 모달에서 저장하기를 누르면 저장하고 토스트를 띄운다", async () => {
    const { onSave } = renderForm()

    type("기수", "12")
    fireEvent.click(screen.getByRole("button", { name: "저장" }))
    fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({ ...VALUES, generation: "12" }),
    )
    expect(await screen.findByText(GENERATION_SAVED_MESSAGE)).toBeVisible()
    // 저장한 값이 새 기준이 되어 다시 꺼진다
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()
  })

  it("삭제 모달에서 취소하면 삭제하지 않고, 삭제하기를 누르면 삭제한다", async () => {
    const { onDelete } = renderForm()

    fireEvent.click(screen.getByRole("button", { name: "기수 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "취소" }))
    expect(onDelete).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "기수 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))
    await waitFor(() => expect(onDelete).toHaveBeenCalledOnce())
  })
})

const EMPTY: GenerationFormValues = {
  generation: "",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
}

function renderCreateForm(onCreate = vi.fn(async () => {})) {
  const onCancel = vi.fn()
  render(
    <ToastProvider>
      <GenerationInfoForm
        initialValues={EMPTY}
        lastGeneration="11"
        mode="create"
        onCancel={onCancel}
        onCreate={onCreate}
      />
    </ToastProvider>,
  )
  return { onCreate, onCancel }
}

const fillValid = () => {
  type("기수", "12")
  type("시작 날짜", "20260901")
  type("시작 시간", "0000")
  type("종료 날짜", "20270228")
  type("종료 시간", "2359")
}

describe("GenerationInfoForm 새 기수 생성", () => {
  it("취소와 기수 생성 버튼만 있고 삭제·초기화·저장은 없다", () => {
    const { onCancel } = renderCreateForm()

    expect(screen.getByRole("button", { name: "기수 생성" })).toBeEnabled()
    expect(
      screen.queryByRole("button", { name: "기수 삭제" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "저장" }),
    ).not.toBeInTheDocument()
    expect(input("기수")).not.toHaveAttribute("readonly")

    fireEvent.click(screen.getByRole("button", { name: "취소" }))
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it("빈칸이 있으면 생성 모달을 열지 않고 토스트로 알린다", async () => {
    const { onCreate } = renderCreateForm()

    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))

    expect(
      await screen.findByText(GENERATION_ERROR.required, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("생성 모달에서 생성하기를 누르면 입력한 값으로 만든다", async () => {
    const { onCreate } = renderCreateForm()

    fillValid()
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))
    expect(await screen.findByText("새 기수를 생성하시겠어요?")).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "생성하기" }))

    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        generation: "12",
        startDate: "2026-09-01",
        startTime: "00:00",
        endDate: "2027-02-28",
        endTime: "23:59",
      }),
    )
  })

  it("만들지 못하면 생성 불가 토스트를 띄운다", async () => {
    renderCreateForm(
      vi.fn(async () => {
        throw new Error("이미 있는 기수")
      }),
    )

    fillValid()
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))
    fireEvent.click(await screen.findByRole("button", { name: "생성하기" }))

    expect(
      await screen.findByText(GENERATION_CREATE_FAILED_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
  })

  it("마지막 기수를 모르면 기수 칸 아래 안내를 비운다", () => {
    render(
      <ToastProvider>
        <GenerationInfoForm
          initialValues={EMPTY}
          lastGeneration=""
          mode="create"
          onCancel={vi.fn()}
          onCreate={vi.fn(async () => {})}
        />
      </ToastProvider>,
    )

    expect(screen.queryByText(/현재 마지막 기수는/)).not.toBeInTheDocument()
  })
})
