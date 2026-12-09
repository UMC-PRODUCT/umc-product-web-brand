import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { SchoolCreateError, SchoolUpdateError } from "@/api/school.api"

import {
  SCHOOL_DUPLICATE_MESSAGE,
  SCHOOL_SAVE_FAILED_MESSAGE,
  SchoolInfoForm,
} from "./SchoolInfoForm"
import {
  EMPTY_SCHOOL_FORM,
  SCHOOL_ERROR,
  SCHOOL_LOGO_MAX_SIZE,
  SCHOOL_LOGO_REJECT_MESSAGE,
  type SchoolFormValues,
} from "./schoolForm"

const EDIT_VALUES: SchoolFormValues = {
  schoolName: "한국공학대학교",
  shortName: "한공대",
  logoUrl: "https://example.com/logo.png",
  instagramUrl: "https://instagram.com/umc_tuk",
  youtubeUrl: "https://youtube.com/@umc_tuk",
  kakaoUrl: "https://open.kakao.com/o/umc_tuk",
  memo: "11기 참여 학교",
}

let objectUrlSeq = 0
const createObjectURLMock = vi.fn((_blob: Blob | MediaSource) => {
  objectUrlSeq += 1
  return `blob:mock-logo-${objectUrlSeq}`
})
const revokeObjectURLMock = vi.fn((_url: string) => {})

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  "createObjectURL",
)
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  "revokeObjectURL",
)

beforeAll(() => {
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    writable: true,
    value: createObjectURLMock,
  })
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    writable: true,
    value: revokeObjectURLMock,
  })
})

beforeEach(() => {
  objectUrlSeq = 0
  createObjectURLMock.mockClear()
  revokeObjectURLMock.mockClear()
})

afterAll(() => {
  if (originalCreateObjectURL) {
    Object.defineProperty(URL, "createObjectURL", originalCreateObjectURL)
  } else {
    Reflect.deleteProperty(URL, "createObjectURL")
  }
  if (originalRevokeObjectURL) {
    Object.defineProperty(URL, "revokeObjectURL", originalRevokeObjectURL)
  } else {
    Reflect.deleteProperty(URL, "revokeObjectURL")
  }
})

function renderForm(
  overrides: Partial<Parameters<typeof SchoolInfoForm>[0]> = {},
) {
  const onSubmit = vi.fn(async () => {})
  const onDelete = vi.fn(async () => {})
  const view = render(
    <ToastProvider>
      <SchoolInfoForm
        canEdit
        initialValues={EMPTY_SCHOOL_FORM}
        mode="create"
        onDelete={onDelete}
        onSubmit={onSubmit}
        {...overrides}
      />
    </ToastProvider>,
  )
  return { ...view, onSubmit, onDelete }
}

const textbox = (name: string) => screen.getByRole("textbox", { name })
const changeField = (name: string, value: string) =>
  fireEvent.change(textbox(name), { target: { value } })
const logoFileInput = () => {
  const input = document.querySelector<HTMLInputElement>("input[type='file']")
  if (!input) throw new Error("로고 파일 입력을 찾지 못했습니다")
  return input
}

describe("SchoolInfoForm 제출과 검증", () => {
  it("빈 상태로 저장하면 필수 입력 토스트를 띄우고 onSubmit을 부르지 않는다", async () => {
    const { onSubmit } = renderForm()

    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(
      await screen.findByText(SCHOOL_ERROR.required, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
    expect(textbox("공식 이름")).toHaveAttribute("aria-invalid", "true")
    expect(textbox("약칭")).toHaveAttribute("aria-invalid", "true")
    expect(logoFileInput()).toHaveAttribute("aria-invalid", "true")
    expect(textbox("공식 이름")).toHaveAccessibleDescription(
      SCHOOL_ERROR.required,
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("필수 항목을 채워 저장하면 공백을 정리한 값으로 onSubmit을 부른다", async () => {
    const { onSubmit } = renderForm()
    const png = new File(["logo"], "logo.png", { type: "image/png" })

    changeField("공식 이름", "  한국대학교  ")
    changeField("약칭", " 한국대 ")
    fireEvent.change(logoFileInput(), { target: { files: [png] } })
    changeField("Instagram", "  https://instagram.com/umc  ")
    changeField("Youtube", " https://youtube.com/@umc ")
    changeField("Kakao", " https://pf.kakao.com/umc ")
    changeField("메모 사항", "  메모 내용  ")

    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        schoolName: "한국대학교",
        shortName: "한국대",
        logoUrl: "blob:mock-logo-1",
        instagramUrl: "https://instagram.com/umc",
        youtubeUrl: "https://youtube.com/@umc",
        kakaoUrl: "https://pf.kakao.com/umc",
        memo: "메모 내용",
      }),
    )
  })

  it("이미 등록된 학교 오류면 중복 안내 토스트를 띄운다", async () => {
    renderForm({
      initialValues: EDIT_VALUES,
      mode: "create",
      onSubmit: vi.fn(async () => {
        throw new SchoolCreateError(SCHOOL_DUPLICATE_MESSAGE)
      }),
    })

    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(
      await screen.findByText(SCHOOL_DUPLICATE_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
  })

  it("수정 시 중복 오류면 중복 안내 토스트를, 그 외 오류면 일반 실패 토스트를 띄운다", async () => {
    const { unmount } = renderForm({
      initialValues: EDIT_VALUES,
      mode: "edit",
      onSubmit: vi.fn(async () => {
        throw new SchoolUpdateError(SCHOOL_DUPLICATE_MESSAGE)
      }),
    })

    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(
      await screen.findByText(SCHOOL_DUPLICATE_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()

    unmount()

    renderForm({
      initialValues: EDIT_VALUES,
      mode: "edit",
      onSubmit: vi.fn(async () => {
        throw new Error("network error")
      }),
    })

    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(
      await screen.findByText(SCHOOL_SAVE_FAILED_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
  })
})

describe("SchoolInfoForm 초기화와 삭제", () => {
  it("초기화 모달에서 초기화하기를 누르면 편집한 값을 초깃값으로 되돌린다", async () => {
    renderForm({ initialValues: EDIT_VALUES, mode: "edit" })

    changeField("공식 이름", "다른대학교")
    changeField("약칭", "다른대")
    changeField("메모 사항", "임시 메모")

    fireEvent.click(screen.getByRole("button", { name: "초기화" }))
    expect(
      await screen.findByText("등록된 학교 정보를 초기화 하시겠어요?"),
    ).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "초기화하기" }))

    expect(textbox("공식 이름")).toHaveValue(EDIT_VALUES.schoolName)
    expect(textbox("약칭")).toHaveValue(EDIT_VALUES.shortName)
    expect(textbox("메모 사항")).toHaveValue(EDIT_VALUES.memo)
  })

  it("학교 삭제 버튼은 수정 모드이면서 삭제 권한이 있을 때만 보인다", () => {
    const { unmount: unmountCreate } = renderForm({
      mode: "create",
      canDelete: true,
    })
    expect(
      screen.queryByRole("button", { name: "학교 삭제" }),
    ).not.toBeInTheDocument()
    unmountCreate()

    const { unmount: unmountEditNoDelete } = renderForm({
      mode: "edit",
      initialValues: EDIT_VALUES,
      canDelete: false,
    })
    expect(
      screen.queryByRole("button", { name: "학교 삭제" }),
    ).not.toBeInTheDocument()
    unmountEditNoDelete()

    renderForm({
      mode: "edit",
      initialValues: EDIT_VALUES,
      canDelete: true,
    })
    expect(screen.getByRole("button", { name: "학교 삭제" })).toBeVisible()
  })

  it("삭제 모달에서 취소하면 삭제하지 않고, 삭제하기를 누르면 onDelete를 부른다", async () => {
    const { onDelete } = renderForm({
      mode: "edit",
      initialValues: EDIT_VALUES,
      canDelete: true,
    })

    fireEvent.click(screen.getByRole("button", { name: "학교 삭제" }))
    expect(
      await screen.findByText("등록된 학교를 삭제하시겠어요?"),
    ).toBeVisible()
    fireEvent.click(screen.getByRole("button", { name: "취소" }))
    expect(onDelete).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "학교 삭제" }))
    fireEvent.click(await screen.findByRole("button", { name: "삭제하기" }))
    await waitFor(() => expect(onDelete).toHaveBeenCalledOnce())
  })
})

describe("SchoolInfoForm 읽기 전용과 로고 업로드", () => {
  it("읽기 전용이면 이름·링크를 텍스트로, 로고를 이미지로 보여 주고 메모는 비활성 입력이며 초기화·저장이 비활성이다", () => {
    renderForm({
      mode: "edit",
      initialValues: {
        ...EDIT_VALUES,
        youtubeUrl: "",
      },
      canEdit: false,
      canDelete: true,
    })

    // 메모 TextArea 외에는 텍스트 입력칸과 파일 입력칸이 없다
    expect(screen.getAllByRole("textbox")).toHaveLength(1)
    expect(textbox("메모 사항")).toBeDisabled()
    expect(textbox("메모 사항")).toHaveValue(EDIT_VALUES.memo)
    expect(document.querySelector("input[type='file']")).toBeNull()

    // 학교 이름·약칭·외부 링크는 텍스트로 표시되고 빈 링크는 '-'로 표시된다
    expect(screen.getByText(EDIT_VALUES.schoolName)).toBeVisible()
    expect(screen.getByText(EDIT_VALUES.shortName)).toBeVisible()
    expect(screen.getByText(EDIT_VALUES.instagramUrl)).toBeVisible()
    expect(screen.getByText("-")).toBeVisible()
    expect(screen.getByText(EDIT_VALUES.kakaoUrl)).toBeVisible()

    // 로고는 일반 img로 표시된다
    const logo = screen.getByRole("img", {
      name: `${EDIT_VALUES.schoolName} 로고`,
    })
    expect(logo).toHaveAttribute("src", EDIT_VALUES.logoUrl)

    // 필수 표시·예시 캡션·외부 링크 설명·로고 편집 버튼은 보이지 않는다
    expect(screen.queryByText("*")).not.toBeInTheDocument()
    expect(screen.queryByText(/예시: 한국대학교/)).not.toBeInTheDocument()
    expect(
      screen.queryByText(/학교 공식 SNS 링크를 입력하세요/),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "이미지 변경" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "이미지 삭제" }),
    ).not.toBeInTheDocument()

    // 초기화·저장 버튼은 비활성이고 학교 삭제 버튼은 없다
    expect(screen.getByRole("button", { name: "초기화" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: "학교 삭제" }),
    ).not.toBeInTheDocument()
  })

  it("읽기 전용에서 로고가 null이면 로고 없음 자리 표시자를 렌더링한다", () => {
    renderForm({
      mode: "edit",
      initialValues: { ...EDIT_VALUES, logoUrl: null },
      canEdit: false,
    })

    const placeholder = screen.getByRole("img", {
      name: "등록된 로고가 없어요",
    })
    expect(placeholder).toBeVisible()
    expect(placeholder.tagName).toBe("DIV")
  })

  it("허용하지 않는 형식의 로고 파일은 거부 토스트를 띄운다", async () => {
    renderForm()
    const jpg = new File(["logo"], "logo.jpg", { type: "image/jpeg" })

    fireEvent.change(logoFileInput(), { target: { files: [jpg] } })

    expect(
      await screen.findByText(SCHOOL_LOGO_REJECT_MESSAGE.type, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
    expect(createObjectURLMock).not.toHaveBeenCalled()
  })

  it("용량을 초과한 로고 파일은 용량 제한 토스트를 띄운다", async () => {
    renderForm()
    const bigPng = new File(["x"], "big.png", { type: "image/png" })
    Object.defineProperty(bigPng, "size", { value: SCHOOL_LOGO_MAX_SIZE + 1 })

    fireEvent.change(logoFileInput(), { target: { files: [bigPng] } })

    expect(
      await screen.findByText(SCHOOL_LOGO_REJECT_MESSAGE.size, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()
    expect(createObjectURLMock).not.toHaveBeenCalled()
  })

  it("로고를 올리고 교체·삭제·언마운트할 때 직접 만든 object URL을 해제한다", () => {
    const { unmount } = renderForm()
    const removeButton = screen.getByRole("button", { name: "이미지 삭제" })
    expect(removeButton).toBeDisabled()

    const first = new File(["1"], "first.png", { type: "image/png" })
    fireEvent.change(logoFileInput(), { target: { files: [first] } })
    expect(createObjectURLMock).toHaveBeenCalledWith(first)
    expect(removeButton).toBeEnabled()

    const second = new File(["2"], "second.svg", { type: "image/svg+xml" })
    fireEvent.change(logoFileInput(), { target: { files: [second] } })
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-logo-1")
    expect(createObjectURLMock).toHaveBeenCalledWith(second)

    fireEvent.click(removeButton)
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-logo-2")
    expect(removeButton).toBeDisabled()

    const third = new File(["3"], "third.png", { type: "image/png" })
    fireEvent.change(logoFileInput(), { target: { files: [third] } })
    unmount()
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-logo-3")
  })

  it("onSubmit 안에서 이동으로 폼이 언마운트되어도 제출한 로고 object URL은 해제하지 않는다", async () => {
    let unmountForm: (() => void) | undefined
    const onSubmit = vi.fn(async () => {
      // 실제 라우트는 onSubmit 안에서 목록으로 이동해 await 완료 전에 폼이 언마운트된다
      unmountForm?.()
    })
    const { unmount } = renderForm({
      initialValues: { ...EDIT_VALUES, logoUrl: null },
      mode: "edit",
      onSubmit,
    })
    unmountForm = unmount

    const logo = new File(["logo"], "logo.png", { type: "image/png" })
    fireEvent.change(logoFileInput(), { target: { files: [logo] } })
    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ logoUrl: "blob:mock-logo-1" }),
      ),
    )
    expect(
      screen.queryByRole("button", { name: "저장" }),
    ).not.toBeInTheDocument()
    expect(revokeObjectURLMock).not.toHaveBeenCalledWith("blob:mock-logo-1")
  })

  it("저장에 실패한 뒤 언마운트하면 직접 만든 로고 object URL을 그대로 해제한다", async () => {
    const { unmount } = renderForm({
      initialValues: { ...EDIT_VALUES, logoUrl: null },
      mode: "edit",
      onSubmit: vi.fn(async () => {
        throw new Error("save failed")
      }),
    })

    const logo = new File(["logo"], "logo.png", { type: "image/png" })
    fireEvent.change(logoFileInput(), { target: { files: [logo] } })
    fireEvent.click(screen.getByRole("button", { name: "저장" }))

    expect(
      await screen.findByText(SCHOOL_SAVE_FAILED_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeVisible()

    unmount()
    expect(revokeObjectURLMock).toHaveBeenCalledWith("blob:mock-logo-1")
  })

  it("이미지 변경 버튼을 누르면 로고 파일 선택 창을 연다", () => {
    renderForm()
    const clickSpy = vi.spyOn(logoFileInput(), "click")

    fireEvent.click(screen.getByRole("button", { name: "이미지 변경" }))

    expect(clickSpy).toHaveBeenCalledOnce()
  })
})
