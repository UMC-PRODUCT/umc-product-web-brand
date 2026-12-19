import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { describe, expect, it, vi } from "vitest"

import {
  type GenerationCreateInput,
  type GenerationUpdateInput,
} from "@/api/generation.types"

import {
  GENERATION_CREATE_FAILED_MESSAGE,
  GENERATION_SAVE_FAILED_MESSAGE,
  GENERATION_SAVED_MESSAGE,
  GenerationInfoForm,
} from "./GenerationInfoForm"
import { GenerationPartsCard } from "./GenerationPartsCard"
import { GENERATION_ERROR, type GenerationFormValues } from "./generationForm"

const VALUES: GenerationFormValues = {
  generation: "11",
  startDate: "2026-03-01",
  startTime: "00:00",
  endDate: "2026-08-31",
  endTime: "23:59",
  recruitingStartDate: "2026-02-09",
  recruitingStartTime: "09:00",
  recruitingEndDate: "2026-02-23",
  recruitingEndTime: "23:59",
}

// 공식 리크루팅 기간이 없는 기존 기수
const VALUES_WITHOUT_RECRUITING: GenerationFormValues = {
  ...VALUES,
  recruitingStartDate: "",
  recruitingStartTime: "",
  recruitingEndDate: "",
  recruitingEndTime: "",
}

// axios 오류 모양(isAxiosError, response.status, response.data.message)만 흉내 낸다
function serverError(status: number, message?: string) {
  return Object.assign(new Error(`Request failed with status ${status}`), {
    isAxiosError: true,
    response: { status, data: message ? { code: "TEST", message } : {} },
  })
}

const PARTS = [
  { partId: "1", name: "PM" },
  { partId: "2", name: "Design" },
]

function renderForm(
  props: {
    canEdit?: boolean
    canEditRecruitingStart?: boolean
    canEditParts?: boolean
    canDeleteParts?: boolean
    initialValues?: GenerationFormValues
    canDelete?: boolean
    initialParts?: { partId: string; name: string }[]
    onSave?: () => Promise<void>
  } = {},
) {
  const onSave = vi.fn<(input: GenerationUpdateInput) => Promise<void>>(
    props.onSave ?? (async () => {}),
  )
  const onDelete = vi.fn(async () => {})
  render(
    <ToastProvider>
      <GenerationInfoForm
        canEdit
        initialValues={VALUES}
        onDelete={onDelete}
        {...props}
        onSave={onSave}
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
    expect(input("기수")).toBeEnabled()
  })

  it("읽기 권한이면 하단 버튼이 없고 추가하기 버튼과 모든 칸이 비활성이다", () => {
    renderForm({ canEdit: false })

    for (const name of ["기수 삭제", "초기화", "저장"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument()
    }
    expect(screen.getByRole("button", { name: "추가하기" })).toBeDisabled()
    for (const name of [
      "기수",
      "시작 날짜",
      "시작 시간",
      "종료 날짜",
      "종료 시간",
      "활동 년도",
    ]) {
      expect(input(name)).toBeDisabled()
    }
    // 값은 그대로 읽을 수 있다
    expect(input("시작 날짜")).toHaveValue("2026-03-01")
  })
})

describe("GenerationInfoForm 수정·삭제 권한 분리", () => {
  it("수정은 막히고 삭제만 되면 칸은 비활성이고 기수 삭제 버튼만 있다", () => {
    renderForm({ canEdit: false, canDelete: true })

    expect(screen.getByRole("button", { name: "기수 삭제" })).toBeVisible()
    for (const name of ["초기화", "저장"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument()
    }
    expect(input("기수")).toBeDisabled()
    expect(screen.getByRole("button", { name: "추가하기" })).toBeDisabled()
  })

  it("수정만 되고 삭제는 막히면 칸을 고칠 수 있고 초기화·저장 버튼만 있다", () => {
    renderForm({ canEdit: true, canDelete: false })

    expect(
      screen.queryByRole("button", { name: "기수 삭제" }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "초기화" })).toBeVisible()
    expect(screen.getByRole("button", { name: "저장" })).toBeVisible()
    expect(input("기수")).toBeEnabled()
  })
})

describe("GenerationInfoForm 저장 실패", () => {
  async function saveWith(error: unknown) {
    renderForm({
      onSave: async () => {
        throw error
      },
    })
    type("기수", "12")
    fireEvent.click(screen.getByRole("button", { name: "저장" }))
    fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))
  }

  const toastText = (text: string) =>
    screen.findByText(text, { selector: ".umc-toast__message" })

  it("4xx 오류면 서버 문구를 토스트로 보여 준다", async () => {
    await saveWith(
      serverError(409, "운영 중인 기수의 정보는 수정할 수 없어요."),
    )

    expect(
      await toastText("운영 중인 기수의 정보는 수정할 수 없어요."),
    ).toBeVisible()
    expect(
      screen.queryByText(GENERATION_SAVE_FAILED_MESSAGE),
    ).not.toBeInTheDocument()
    // 저장하지 못했으니 바꾼 값이 남아 다시 저장할 수 있다
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled()
  })

  it("4xx인데 서버 문구가 없으면 기본 문구를 보여 준다", async () => {
    await saveWith(serverError(403))

    expect(await toastText(GENERATION_SAVE_FAILED_MESSAGE)).toBeVisible()
  })

  it("5xx 오류면 서버 문구 대신 기본 문구를 보여 준다", async () => {
    await saveWith(serverError(500, "Internal Server Error"))

    expect(await toastText(GENERATION_SAVE_FAILED_MESSAGE)).toBeVisible()
    expect(screen.queryByText("Internal Server Error")).not.toBeInTheDocument()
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
    // 토스트가 사라져도 화면 낭독기로 이유를 들을 수 있다
    expect(input("기수")).toHaveAccessibleDescription(
      expect.stringContaining(GENERATION_ERROR.required),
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
      expect(onSave).toHaveBeenCalledWith({
        info: { ...VALUES, generation: "12" },
      }),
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
  recruitingStartDate: "",
  recruitingStartTime: "",
  recruitingEndDate: "",
  recruitingEndTime: "",
}

function renderCreateForm(
  onCreate = vi.fn(async (_input: GenerationCreateInput) => {}),
) {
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

const fillValidRecruiting = () => {
  type("리크루팅 시작 날짜", "20260810")
  type("리크루팅 시작 시간", "0900")
  type("리크루팅 종료 날짜", "20260824")
  type("리크루팅 종료 시간", "2359")
}

const fillValidInfo = () => {
  type("기수", "12")
  type("시작 날짜", "20260901")
  type("시작 시간", "0000")
  type("종료 날짜", "20270228")
  type("종료 시간", "2359")
  fillValidRecruiting()
}

const CREATED_VALUES = {
  generation: "12",
  startDate: "2026-09-01",
  startTime: "00:00",
  endDate: "2027-02-28",
  endTime: "23:59",
  recruitingStartDate: "2026-08-10",
  recruitingStartTime: "09:00",
  recruitingEndDate: "2026-08-24",
  recruitingEndTime: "23:59",
}

const fillValidParts = () => {
  type("파트 01 이름", "PM")
  type("파트 02 이름", "Design")
  type("파트 03 이름", "Web")
  type("파트 04 이름", "Android")
}

const fillValid = () => {
  fillValidInfo()
  fillValidParts()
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
    expect(input("기수")).toBeEnabled()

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
        ...CREATED_VALUES,
        parts: ["PM", "Design", "Web", "Android"],
      }),
    )
  })

  it("파트 이름 앞뒤 공백은 빼서 넘긴다", async () => {
    const { onCreate } = renderCreateForm()

    fillValid()
    type("파트 01 이름", "  PM  ")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))
    fireEvent.click(await screen.findByRole("button", { name: "생성하기" }))

    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith(
        expect.objectContaining({ parts: ["PM", "Design", "Web", "Android"] }),
      ),
    )
  })

  it("RECRUITING-0600 오류면 서버 문구를 토스트로 보여 준다", async () => {
    const message =
      "활동 파트 이름을 확인해주세요. 빈 이름과 중복 이름은 등록할 수 없어요."
    renderCreateForm(
      vi.fn(async () => {
        throw Object.assign(new Error("Request failed with status 400"), {
          isAxiosError: true,
          response: {
            status: 400,
            data: { code: "RECRUITING-0600", message },
          },
        })
      }),
    )

    fillValid()
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))
    fireEvent.click(await screen.findByRole("button", { name: "생성하기" }))

    expect(
      await screen.findByText(message, { selector: ".umc-toast__message" }),
    ).toBeVisible()
    expect(
      screen.queryByText(GENERATION_CREATE_FAILED_MESSAGE),
    ).not.toBeInTheDocument()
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

  it("기수 관리 화면에는 마지막 기수 안내를 두지 않는다", () => {
    renderForm()

    expect(screen.queryByText(/현재 마지막 기수는/)).not.toBeInTheDocument()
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

describe("GenerationInfoForm 활동 파트", () => {
  it("생성 화면은 빈 줄 4개로 시작하고 추가하기를 누르면 5번째 줄이 생기며 포커스가 옮겨진다", () => {
    renderCreateForm()

    for (const number of ["01", "02", "03", "04"]) {
      const field = input(`파트 ${number} 이름`)
      expect(field).toHaveValue("")
      expect(field).toHaveAttribute("aria-required", "true")
      expect(field).not.toHaveAttribute("required")
    }

    fireEvent.click(screen.getByRole("button", { name: "추가하기" }))

    const fifth = input("파트 05 이름")
    expect(fifth).toHaveValue("")
    expect(fifth).toHaveAttribute("aria-required", "true")
    expect(fifth).toHaveFocus()
  })

  it("파트명이 비어 있으면 생성 모달 대신 필수 토스트가 뜨고 모두 채우면 파트와 함께 onCreate를 부른다", async () => {
    const { onCreate } = renderCreateForm()

    fillValidInfo()
    type("파트 01 이름", "PM")
    type("파트 02 이름", "   ")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))

    expect(
      await screen.findByText(GENERATION_ERROR.required, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
    expect(input("파트 01 이름")).not.toHaveAttribute("aria-invalid")
    expect(input("파트 02 이름")).toHaveAttribute("aria-invalid", "true")
    expect(input("파트 02 이름")).toHaveAccessibleDescription(
      GENERATION_ERROR.required,
    )

    // 고치기 시작하면 그 칸의 오류를 지운다
    type("파트 02 이름", "Design")
    expect(input("파트 02 이름")).not.toHaveAttribute("aria-invalid")

    type("파트 03 이름", "Web")
    type("파트 04 이름", "Android")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))
    fireEvent.click(await screen.findByRole("button", { name: "생성하기" }))

    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        ...CREATED_VALUES,
        parts: ["PM", "Design", "Web", "Android"],
      }),
    )
  })

  it("기수 정보 빈칸과 파트 빈칸이 함께 있어도 필수 토스트는 한 번만 띄운다", async () => {
    renderCreateForm()

    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))

    const messages = await screen.findAllByText(GENERATION_ERROR.required, {
      selector: ".umc-toast__message",
    })
    expect(messages).toHaveLength(1)
  })

  it("줄을 삭제하면 번호가 다시 매겨지고 포커스가 옮겨지며 마지막 한 줄의 삭제 버튼은 비활성이다", () => {
    renderCreateForm()

    type("파트 01 이름", "PM")
    type("파트 02 이름", "Design")
    type("파트 03 이름", "Web")
    type("파트 04 이름", "Android")

    // 2번 줄을 삭제하면 바로 위 1번 줄로 포커스가 옮겨지고 남은 줄이 01~03으로 매겨진다
    fireEvent.click(screen.getByRole("button", { name: "파트 02 삭제" }))
    expect(input("파트 01 이름")).toHaveValue("PM")
    expect(input("파트 02 이름")).toHaveValue("Web")
    expect(input("파트 03 이름")).toHaveValue("Android")
    expect(input("파트 01 이름")).toHaveFocus()

    // 1번 줄을 삭제하면 위 줄이 없으므로 새 첫 줄로 포커스가 옮겨진다
    fireEvent.click(screen.getByRole("button", { name: "파트 01 삭제" }))
    expect(input("파트 01 이름")).toHaveValue("Web")
    expect(input("파트 02 이름")).toHaveValue("Android")
    expect(input("파트 01 이름")).toHaveFocus()

    // 한 줄만 남으면 삭제 버튼이 비활성이다
    fireEvent.click(screen.getByRole("button", { name: "파트 02 삭제" }))
    expect(input("파트 01 이름")).toHaveValue("Web")
    expect(screen.getByRole("button", { name: "파트 01 삭제" })).toBeDisabled()
  })

  it("읽기 전용에서는 추가하기와 삭제 버튼이 숨겨지지 않고 비활성이다", () => {
    render(
      <GenerationPartsCard
        invalidPartKeys={new Set()}
        onAdd={vi.fn()}
        onChange={vi.fn()}
        onRemove={vi.fn()}
        canDeleteSaved
        parts={[
          { key: "p1", partId: "1", name: "PM" },
          { key: "p2", partId: "2", name: "Design" },
        ]}
        readOnly
        requiredErrorId="required-error"
      />,
    )

    expect(screen.getByRole("button", { name: "추가하기" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "파트 01 삭제" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "파트 02 삭제" })).toBeDisabled()
    expect(input("파트 01 이름")).toBeDisabled()
    expect(input("파트 02 이름")).toBeDisabled()
    expect(input("파트 01 이름")).not.toHaveAttribute("aria-required")
    expect(input("파트 02 이름")).not.toHaveAttribute("aria-required")
  })
})

describe("GenerationInfoForm 관리 화면 활동 파트", () => {
  const save = async () => {
    fireEvent.click(screen.getByRole("button", { name: "저장" }))
    fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))
  }
  const button = (name: string) => screen.getByRole("button", { name })

  it("등록된 파트를 보여 주고, 추가하기는 켜져 있고 저장된 파트 삭제는 canDeleteParts가 있어야 켜진다", () => {
    renderForm({ initialParts: PARTS })

    expect(input("파트 01 이름")).toHaveValue("PM")
    expect(input("파트 02 이름")).toHaveValue("Design")
    expect(input("파트 01 이름")).toBeEnabled()
    expect(button("추가하기")).toBeEnabled()
    expect(button("파트 01 삭제")).toBeDisabled()
    expect(button("파트 02 삭제")).toBeDisabled()
  })

  it("canDeleteParts가 false여도 새로 더한 줄은 지울 수 있고 저장된 줄은 그대로 잠겨 있다", () => {
    renderForm({ initialParts: PARTS, canDeleteParts: false })

    fireEvent.click(button("추가하기"))
    expect(input("파트 03 이름")).toHaveFocus()
    expect(button("파트 01 삭제")).toBeDisabled()
    expect(button("파트 02 삭제")).toBeDisabled()
    expect(button("파트 03 삭제")).toBeEnabled()

    fireEvent.click(button("파트 03 삭제"))
    expect(screen.queryByRole("textbox", { name: "파트 03 이름" })).toBeNull()
  })

  it("canDeleteParts가 true면 저장된 줄도 지울 수 있지만 마지막 한 줄은 지울 수 없다", () => {
    renderForm({ initialParts: PARTS, canDeleteParts: true })

    fireEvent.click(button("파트 01 삭제"))

    expect(input("파트 01 이름")).toHaveValue("Design")
    expect(button("파트 01 삭제")).toBeDisabled()
  })

  it("추가, 이름 변경, 삭제를 한 번의 저장 값에 담는다", async () => {
    const { onSave } = renderForm({
      initialParts: [...PARTS, { partId: "3", name: "Web" }],
      canDeleteParts: true,
    })

    type("파트 01 이름", " Product ")
    fireEvent.click(button("파트 03 삭제"))
    fireEvent.click(button("추가하기"))
    type("파트 03 이름", " iOS ")
    await save()

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    expect(onSave.mock.calls[0]?.[0]).toStrictEqual({
      parts: {
        renamed: [{ partId: "1", name: "Product" }],
        added: ["iOS"],
        deletedIds: ["3"],
      },
    })
  })

  it("저장된 줄을 지우고 같은 이름을 새로 더해도 바뀐 것으로 보고 저장한다", async () => {
    const { onSave } = renderForm({
      initialParts: PARTS,
      canDeleteParts: true,
    })
    expect(button("저장")).toBeDisabled()

    fireEvent.click(button("파트 02 삭제"))
    fireEvent.click(button("추가하기"))
    type("파트 02 이름", "Design")

    expect(button("저장")).toBeEnabled()
    await save()
    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    expect(onSave.mock.calls[0]?.[0]).toStrictEqual({
      parts: { renamed: [], added: ["Design"], deletedIds: ["2"] },
    })
  })

  it("새로 더한 파트의 빈 이름은 저장하지 않고 필수 오류를 보여 준다", () => {
    const { onSave } = renderForm({ initialParts: PARTS })

    fireEvent.click(button("추가하기"))
    fireEvent.click(button("저장"))

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(input("파트 03 이름")).toHaveAttribute("aria-invalid", "true")
    expect(onSave).not.toHaveBeenCalled()
  })

  describe("파트가 하나도 없는 기수", () => {
    it("파트를 더해 저장할 수 있고, 더한 줄을 도로 지울 수도 있다", async () => {
      const { onSave } = renderForm({ initialParts: [] })
      expect(button("저장")).toBeDisabled()

      fireEvent.click(button("추가하기"))
      expect(button("파트 01 삭제")).toBeEnabled()
      fireEvent.click(button("파트 01 삭제"))
      expect(button("저장")).toBeDisabled()

      fireEvent.click(button("추가하기"))
      type("파트 01 이름", "PM")
      expect(button("저장")).toBeEnabled()
      expect(button("초기화")).toBeEnabled()
      await save()

      await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      expect(onSave.mock.calls[0]?.[0]).toStrictEqual({
        parts: { renamed: [], added: ["PM"], deletedIds: [] },
      })
    })

    it("운영 중인 기수도 파트를 더하고 초기화할 수 있다", () => {
      renderForm({ canEdit: false, canEditParts: true, canDelete: true })

      expect(button("기수 삭제")).toBeVisible()
      fireEvent.click(button("추가하기"))
      type("파트 01 이름", "PM")
      fireEvent.click(button("초기화"))

      expect(screen.queryByRole("textbox", { name: "파트 01 이름" })).toBeNull()
    })
  })

  describe("새로 저장한 파트의 partId 연결", () => {
    // 저장한 뒤 페이지가 상세를 다시 받아 initialParts를 새 값으로 넘기는 일을 rerender로 흉내 낸다
    function renderWithServerParts(
      initialParts: { partId: string; name: string }[],
      onSave: (input: GenerationUpdateInput) => Promise<void> = async () => {},
    ) {
      const save = vi.fn(onSave)
      const ui = (parts: { partId: string; name: string }[]) => (
        <ToastProvider>
          <GenerationInfoForm
            canDeleteParts
            canEdit
            initialParts={parts}
            initialValues={VALUES}
            onDelete={async () => {}}
            onSave={save}
          />
        </ToastProvider>
      )
      const view = render(ui(initialParts))
      return {
        onSave: save,
        refetched: (parts: { partId: string; name: string }[]) =>
          view.rerender(ui(parts)),
      }
    }

    const clickSave = async () => {
      fireEvent.click(button("저장"))
      fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))
    }
    const WITH_WEB = [...PARTS, { partId: "3", name: "Web" }]

    it("새 파트를 저장한 뒤 이름을 고쳐 다시 저장하면 added가 아니라 renamed로 나간다", async () => {
      const { onSave, refetched } = renderWithServerParts(PARTS)

      fireEvent.click(button("추가하기"))
      type("파트 03 이름", "Web")
      await clickSave()
      await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      expect(onSave.mock.calls[0]?.[0].parts).toEqual({
        renamed: [],
        added: ["Web"],
        deletedIds: [],
      })

      refetched(WITH_WEB)
      await waitFor(() => expect(input("파트 03 이름")).toBeEnabled())
      // 포커스를 잃지 않도록 줄을 다시 만들지 않는다
      type("파트 03 이름", "Server")
      await clickSave()

      await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))
      expect(onSave.mock.calls[1]?.[0]).toStrictEqual({
        parts: {
          renamed: [{ partId: "3", name: "Server" }],
          added: [],
          deletedIds: [],
        },
      })
    })

    it("partId를 붙이기 전에는 파트 카드를 읽기 전용으로 두고 저장을 막는다", async () => {
      const { onSave, refetched } = renderWithServerParts(PARTS)

      fireEvent.click(button("추가하기"))
      type("파트 03 이름", "Web")
      await clickSave()
      await waitFor(() => expect(onSave).toHaveBeenCalledOnce())

      // 상세를 다시 받지 못해 initialParts가 그대로다
      await waitFor(() => expect(input("파트 03 이름")).toBeDisabled())
      expect(button("추가하기")).toBeDisabled()
      expect(button("파트 03 삭제")).toBeDisabled()
      type("기수", "12")
      expect(button("저장")).toBeDisabled()
      fireEvent.submit(button("저장").closest("form") as HTMLFormElement)
      expect(
        screen.queryByRole("button", { name: "저장하기" }),
      ).not.toBeInTheDocument()

      // 다시 시도로 상세를 받으면 풀린다
      refetched(WITH_WEB)
      await waitFor(() => expect(input("파트 03 이름")).toBeEnabled())
      expect(button("추가하기")).toBeEnabled()
      expect(button("저장")).toBeEnabled()
    })

    it("상세를 먼저 받은 뒤 저장이 끝나도 바로 연결한다", async () => {
      const harness = renderWithServerParts(PARTS, async () => {
        // 페이지의 refreshGenerations처럼 저장 요청이 끝나기 전에 상세가 먼저 바뀐다
        harness.refetched(WITH_WEB)
      })

      fireEvent.click(button("추가하기"))
      type("파트 03 이름", "Web")
      await clickSave()

      await waitFor(() => expect(button("추가하기")).toBeEnabled())
      expect(input("파트 03 이름")).toBeEnabled()
    })

    it("요청 중 더 고친 줄은 값을 덮지 않고 partId만 붙인다", async () => {
      let finish: () => void = () => {}
      const { onSave, refetched } = renderWithServerParts(
        PARTS,
        () => new Promise<void>((resolve) => (finish = resolve)),
      )

      fireEvent.click(button("추가하기"))
      type("파트 03 이름", "Web")
      await clickSave()
      await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      type("파트 03 이름", "WebX")
      finish()

      await waitFor(() => expect(button("저장")).toBeDisabled())
      refetched(WITH_WEB)
      await waitFor(() => expect(button("저장")).toBeEnabled())
      expect(input("파트 03 이름")).toHaveValue("WebX")
      await clickSave()

      await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))
      expect(onSave.mock.calls[1]?.[0].parts).toEqual({
        renamed: [{ partId: "3", name: "WebX" }],
        added: [],
        deletedIds: [],
      })
    })

    it("지운 파트와 같은 이름을 새로 더했을 때 오래된 상세의 옛 partId에는 붙지 않는다", async () => {
      const { onSave, refetched } = renderWithServerParts(PARTS)

      fireEvent.click(button("파트 02 삭제"))
      fireEvent.click(button("추가하기"))
      type("파트 02 이름", "Design")
      await clickSave()
      await waitFor(() => expect(onSave).toHaveBeenCalledOnce())

      // 오래된 상세에는 지운 Design(2)이 남아 있다
      refetched([...PARTS])
      await waitFor(() => expect(input("파트 02 이름")).toBeDisabled())

      refetched([
        PARTS[0] as (typeof PARTS)[number],
        { partId: "9", name: "Design" },
      ])
      await waitFor(() => expect(input("파트 02 이름")).toBeEnabled())
      type("파트 02 이름", "Server")
      await clickSave()

      await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))
      expect(onSave.mock.calls[1]?.[0].parts).toEqual({
        renamed: [{ partId: "9", name: "Server" }],
        added: [],
        deletedIds: [],
      })
    })

    it("요청 중 지운 새 줄은 다음 저장에서 deletedIds로 나간다", async () => {
      let finish: () => void = () => {}
      const { onSave, refetched } = renderWithServerParts(
        PARTS,
        () => new Promise<void>((resolve) => (finish = resolve)),
      )

      fireEvent.click(button("추가하기"))
      type("파트 03 이름", "Web")
      await clickSave()
      await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      fireEvent.click(button("파트 03 삭제"))
      finish()
      await waitFor(() => expect(button("저장")).toBeDisabled())
      refetched(WITH_WEB)

      await waitFor(() => expect(button("저장")).toBeEnabled())
      await clickSave()
      await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2))
      expect(onSave.mock.calls[1]?.[0].parts).toEqual({
        renamed: [],
        added: [],
        deletedIds: ["3"],
      })
    })
  })

  it("운영 중인 기수는 정보 칸이 비활성이고 파트 이름만 parts로 저장한다", async () => {
    const { onSave } = renderForm({
      canEdit: false,
      canEditParts: true,
      canDelete: true,
      initialParts: PARTS,
    })

    expect(input("기수")).toBeDisabled()
    expect(input("시작 날짜")).toBeDisabled()
    expect(input("파트 01 이름")).toBeEnabled()
    expect(button("기수 삭제")).toBeVisible()

    type("파트 02 이름", " Server ")
    await save()

    await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    expect(onSave.mock.calls[0]?.[0]).toStrictEqual({
      parts: {
        renamed: [{ partId: "2", name: "Server" }],
        added: [],
        deletedIds: [],
      },
    })
    await waitFor(() => expect(input("파트 02 이름")).toHaveValue("Server"))
    expect(button("저장")).toBeDisabled()
  })

  it.each<[string, () => void, GenerationUpdateInput]>([
    [
      "기수 정보만",
      () => type("기수", "12"),
      { info: { ...VALUES, generation: "12" } },
    ],
    [
      "파트만",
      () => type("파트 01 이름", "Server"),
      {
        parts: {
          renamed: [{ partId: "1", name: "Server" }],
          added: [],
          deletedIds: [],
        },
      },
    ],
    [
      "둘 다",
      () => {
        type("기수", "12")
        type("파트 01 이름", "Server")
      },
      {
        info: { ...VALUES, generation: "12" },
        parts: {
          renamed: [{ partId: "1", name: "Server" }],
          added: [],
          deletedIds: [],
        },
      },
    ],
  ])(
    "비활성 기수에서 %s 고치면 바뀐 쪽만 넘긴다",
    async (_label, edit, payload) => {
      const { onSave } = renderForm({ initialParts: PARTS })

      edit()
      await save()

      await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      expect(onSave.mock.calls[0]?.[0]).toStrictEqual(payload)
    },
  )

  it("앞뒤 공백만 더하면 저장이 켜지지 않는다", () => {
    renderForm({ initialParts: PARTS })

    type("파트 01 이름", " PM ")

    expect(button("저장")).toBeDisabled()
    expect(button("초기화")).toBeDisabled()
  })

  it("파트 이름을 지우면 저장하지 않고 필수 오류를 보여 주며, 초기화하면 되돌린다", () => {
    const { onSave } = renderForm({ initialParts: PARTS })

    type("파트 01 이름", "")
    fireEvent.click(button("저장"))

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(input("파트 01 이름")).toHaveAttribute("aria-invalid", "true")
    expect(onSave).not.toHaveBeenCalled()

    fireEvent.click(button("초기화"))
    expect(input("파트 01 이름")).toHaveValue("PM")
    expect(input("파트 01 이름")).not.toHaveAttribute("aria-invalid")
  })
})

describe("GenerationInfoForm 공식 리크루팅 기간", () => {
  const FIELDS = [
    "리크루팅 시작 날짜",
    "리크루팅 시작 시간",
    "리크루팅 종료 날짜",
    "리크루팅 종료 시간",
  ]

  it("친 숫자를 날짜와 시간 형식에 맞추고 25일 안내를 묶음 설명으로 잇는다", () => {
    renderCreateForm()

    type("리크루팅 시작 날짜", "20260801")
    type("리크루팅 시작 시간", "0900")

    expect(input("리크루팅 시작 날짜")).toHaveValue("2026-08-01")
    expect(input("리크루팅 시작 시간")).toHaveValue("09:00")
    // 활동 기간 칸과 활동 년도는 따로 움직인다
    expect(input("시작 날짜")).toHaveValue("")
    expect(input("활동 년도")).toHaveValue("")
    expect(
      screen.getByRole("group", { name: "공식 리크루팅 기간" }),
    ).toHaveAccessibleDescription(
      "공식 리크루팅 기간 최대 25일까지 설정할 수 있어요.",
    )
  })

  it("생성은 비어 있으면 모달 대신 필수 토스트를 띄우고 네 칸을 오류로 표시한다", async () => {
    const { onCreate } = renderCreateForm()

    fillValidInfo()
    for (const name of FIELDS) type(name, "")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))

    expect(
      await screen.findByText(GENERATION_ERROR.required, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    for (const name of FIELDS) {
      expect(input(name)).toHaveAttribute("aria-invalid", "true")
    }
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("채운 값을 생성 요청 값에 넣는다", async () => {
    const { onCreate } = renderCreateForm()

    fillValid()
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))
    fireEvent.click(await screen.findByRole("button", { name: "생성하기" }))

    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        ...CREATED_VALUES,
        parts: ["PM", "Design", "Web", "Android"],
      }),
    )
  })

  it("형식이 틀리면 안내 문구 자리에 오류를 보여 주고 칸을 오류로 표시한다", () => {
    renderCreateForm()

    fillValid()
    type("리크루팅 시작 날짜", "20269999")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))

    const group = screen.getByRole("group", { name: "공식 리크루팅 기간" })
    expect(group).toHaveAccessibleDescription(GENERATION_ERROR.date)
    expect(
      screen.queryByText("공식 리크루팅 기간 최대 25일까지 설정할 수 있어요."),
    ).not.toBeInTheDocument()
    expect(input("리크루팅 시작 날짜")).toHaveAttribute("aria-invalid", "true")
    expect(input("리크루팅 시작 날짜")).toHaveAccessibleDescription(
      GENERATION_ERROR.date,
    )
    expect(input("리크루팅 종료 날짜")).not.toHaveAttribute("aria-invalid")
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("25일을 넘으면 네 칸을 모두 오류로 표시하고, 고치기 시작하면 안내 문구로 돌아온다", () => {
    renderCreateForm()

    fillValid()
    // 2026-08-10 ~ 2026-09-04는 포함 26일이다
    type("리크루팅 종료 날짜", "20260904")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))

    expect(
      screen.getByRole("group", { name: "공식 리크루팅 기간" }),
    ).toHaveAccessibleDescription(GENERATION_ERROR.recruitingTooLong)
    for (const name of FIELDS) {
      expect(input(name)).toHaveAttribute("aria-invalid", "true")
      expect(input(name)).toHaveAccessibleDescription(
        GENERATION_ERROR.recruitingTooLong,
      )
    }

    type("리크루팅 종료 날짜", "2026082")
    expect(screen.queryByText(GENERATION_ERROR.recruitingTooLong)).toBeNull()
    expect(
      screen.getByText("공식 리크루팅 기간 최대 25일까지 설정할 수 있어요."),
    ).toBeVisible()
  })

  it("종료가 시작보다 앞이면 기간 오류 문구를 같은 자리에 보여 준다", () => {
    renderCreateForm()

    fillValid()
    type("리크루팅 종료 날짜", "20260801")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))

    expect(
      screen.getByRole("group", { name: "공식 리크루팅 기간" }),
    ).toHaveAccessibleDescription(GENERATION_ERROR.period)
    // 활동 기간에는 오류를 두지 않는다
    expect(input("시작 날짜")).not.toHaveAttribute("aria-invalid")
  })

  it("활동 시작이 리크루팅 종료와 같은 분이면 활동 기간 네 칸을 오류로 표시한다", () => {
    renderCreateForm()

    fillValid()
    type("시작 날짜", "20260824")
    type("시작 시간", "2359")
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))

    expect(
      screen.getByText(GENERATION_ERROR.activityBeforeRecruitingEnd),
    ).toBeVisible()
    for (const name of ["시작 날짜", "시작 시간", "종료 날짜", "종료 시간"]) {
      expect(input(name)).toHaveAttribute("aria-invalid", "true")
    }
    expect(input("리크루팅 종료 날짜")).not.toHaveAttribute("aria-invalid")

    // 리크루팅 칸을 고치면 두 기간에 걸친 이 오류도 사라진다
    type("리크루팅 종료 시간", "2358")
    expect(
      screen.queryByText(GENERATION_ERROR.activityBeforeRecruitingEnd),
    ).not.toBeInTheDocument()
  })

  it.each([
    ["RECRUITING-0600", "활동 파트 이름을 확인해주세요."],
    ["ORGANIZATION-0107", "공식 리크루팅 기간을 확인해 주세요."],
    ["ORGANIZATION-0110", "아직 새 기수를 생성할 수 없어요."],
  ])("%s 오류면 서버 문구를 토스트로 보여 준다", async (code, message) => {
    renderCreateForm(
      vi.fn(async () => {
        throw Object.assign(new Error("Request failed with status 400"), {
          isAxiosError: true,
          response: { status: 400, data: { code, message } },
        })
      }),
    )

    fillValid()
    fireEvent.click(screen.getByRole("button", { name: "기수 생성" }))
    fireEvent.click(await screen.findByRole("button", { name: "생성하기" }))

    expect(
      await screen.findByText(message, { selector: ".umc-toast__message" }),
    ).toBeVisible()
    expect(
      screen.queryByText(GENERATION_CREATE_FAILED_MESSAGE),
    ).not.toBeInTheDocument()
  })

  it("관리 화면에서 기간을 고치면 저장이 켜지고 저장 값에 담긴다", async () => {
    const { onSave } = renderForm()

    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()
    type("리크루팅 종료 날짜", "20260224")
    expect(screen.getByRole("button", { name: "저장" })).toBeEnabled()
    fireEvent.click(screen.getByRole("button", { name: "저장" }))
    fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))

    await waitFor(() =>
      expect(onSave).toHaveBeenCalledWith({
        info: { ...VALUES, recruitingEndDate: "2026-02-24" },
      }),
    )
    // 초기화하면 서버 값으로 돌아간다
    type("리크루팅 종료 날짜", "20260225")
    fireEvent.click(screen.getByRole("button", { name: "초기화" }))
    expect(input("리크루팅 종료 날짜")).toHaveValue("2026-02-24")
  })

  describe("기간이 없는 기존 기수", () => {
    const renderWithoutRecruiting = () =>
      renderForm({ initialValues: VALUES_WITHOUT_RECRUITING })

    it("네 칸을 비워 둔 채 다른 값만 고쳐 저장할 수 있다", async () => {
      const { onSave } = renderWithoutRecruiting()

      type("기수", "12")
      fireEvent.click(screen.getByRole("button", { name: "저장" }))
      fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))

      await waitFor(() =>
        expect(onSave).toHaveBeenCalledWith({
          info: { ...VALUES_WITHOUT_RECRUITING, generation: "12" },
        }),
      )
      for (const name of FIELDS) {
        expect(input(name)).not.toHaveAttribute("aria-invalid")
      }
    })

    it("하나만 채우면 저장하지 않고 빈 칸을 필수 오류로 알린다", async () => {
      const { onSave } = renderWithoutRecruiting()

      type("리크루팅 시작 날짜", "20260209")
      fireEvent.click(screen.getByRole("button", { name: "저장" }))

      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
      expect(input("리크루팅 시작 날짜")).not.toHaveAttribute("aria-invalid")
      for (const name of FIELDS.slice(1)) {
        expect(input(name)).toHaveAttribute("aria-invalid", "true")
      }
      expect(
        await screen.findByText(GENERATION_ERROR.required, {
          selector: ".umc-toast__message",
        }),
      ).toBeVisible()
      expect(onSave).not.toHaveBeenCalled()
    })

    it("네 칸을 모두 채우면 저장 값에 담는다", async () => {
      const { onSave } = renderWithoutRecruiting()

      type("리크루팅 시작 날짜", "20260209")
      type("리크루팅 시작 시간", "0900")
      type("리크루팅 종료 날짜", "20260223")
      type("리크루팅 종료 시간", "2359")
      fireEvent.click(screen.getByRole("button", { name: "저장" }))
      fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))

      await waitFor(() => expect(onSave).toHaveBeenCalledWith({ info: VALUES }))
    })
  })

  describe("리크루팅이 시작된 뒤", () => {
    it("시작 날짜·시간만 잠그고 종료 칸과 활동 기간은 고칠 수 있다", () => {
      renderForm({ canEditRecruitingStart: false })

      expect(input("리크루팅 시작 날짜")).toBeDisabled()
      expect(input("리크루팅 시작 시간")).toBeDisabled()
      expect(input("리크루팅 시작 날짜")).toHaveValue("2026-02-09")
      expect(input("리크루팅 종료 날짜")).toBeEnabled()
      expect(input("리크루팅 종료 시간")).toBeEnabled()
      expect(input("시작 날짜")).toBeEnabled()
      expect(input("기수")).toBeEnabled()
    })

    it("저장 값에서 시작 날짜·시간을 빼고 바뀐 종료는 담는다", async () => {
      const { onSave } = renderForm({ canEditRecruitingStart: false })

      type("리크루팅 종료 날짜", "20260224")
      fireEvent.click(screen.getByRole("button", { name: "저장" }))
      fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))

      await waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      const info = onSave.mock.calls[0]?.[0].info
      expect(info).toMatchObject({ recruitingEndDate: "2026-02-24" })
      expect(info).not.toHaveProperty("recruitingStartDate")
      expect(info).not.toHaveProperty("recruitingStartTime")
    })

    it("검사에 실패하면 잠긴 칸이 아니라 고칠 수 있는 오류 칸으로 포커스가 간다", async () => {
      renderForm({ canEditRecruitingStart: false })

      // 25일을 넘으면 잠긴 시작 칸까지 네 칸이 모두 오류가 되지만, 맨 앞 칸은 포커스를 받을 수 없다
      type("리크루팅 종료 날짜", "20260310")
      fireEvent.click(screen.getByRole("button", { name: "저장" }))

      expect(input("리크루팅 시작 날짜")).toHaveAttribute(
        "aria-invalid",
        "true",
      )
      await waitFor(() => expect(input("리크루팅 종료 날짜")).toHaveFocus())
    })

    it("기수 정보를 고칠 수 없으면 모든 칸이 비활성이다", () => {
      renderForm({ canEdit: false, canEditRecruitingStart: true })

      for (const name of FIELDS) expect(input(name)).toBeDisabled()
    })
  })
})
