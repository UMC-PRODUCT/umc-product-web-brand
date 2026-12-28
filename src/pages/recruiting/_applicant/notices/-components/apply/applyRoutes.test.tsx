import {
  focusManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import {
  getApplicationForm,
  submitApplicationPreview,
  uploadPortfolioFile,
} from "@/api/application.api"
import { createMockApplyForm } from "@/api/application.mock"
import { createMockApplicationForm } from "@/api/applicationForm.mock"
import {
  getApplyStatus,
  getNotice,
  NoticeNotFoundError,
} from "@/api/notice.api"
import { MOCK_OPEN_NOTICE } from "@/api/notice.mock"
import { type ApplyStatus } from "@/api/notice.types"
import { hasStoredSsoTokenSafely } from "@/auth/sso-client"
import { routeTree } from "@/routeTree.gen"

import {
  LEAVE_DIALOG_DESCRIPTION,
  LEAVE_DIALOG_LEAVE_LABEL,
  LEAVE_DIALOG_STAY_LABEL,
  LEAVE_DIALOG_TITLE,
  MISSING_REQUIRED_TOAST_ACTION,
  MISSING_REQUIRED_TOAST_MESSAGE,
  SUBMIT_FAILED_TOAST_MESSAGE,
} from "./ApplicationForm"
import { PORTFOLIO_PLACEHOLDER } from "./ApplicationQuestionField"
import {
  SUBMIT_CONFIRM_LABEL,
  SUBMIT_CONFIRM_TITLE,
} from "./SubmitConfirmDialog"

vi.mock("@/api/application.api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/application.api")>()),
  getApplicationForm: vi.fn(),
  submitApplicationPreview: vi.fn(),
  uploadPortfolioFile: vi.fn(),
}))

vi.mock("@/api/notice.api", () => ({
  NoticeNotFoundError: class extends Error {},
  getOpenNotice: vi.fn().mockResolvedValue({ generation: 11, notice: null }),
  getClosedNotices: vi.fn().mockResolvedValue({ generation: 11, notices: [] }),
  getApplyStatus: vi.fn(),
  getNotice: vi.fn(),
}))

vi.mock("@/api/member.api", () => ({
  memberApi: {
    getMeIfSignedIn: vi.fn().mockResolvedValue(null),
  },
}))

vi.mock("@/auth/sso-client", () => ({
  hasStoredSsoTokenSafely: vi.fn(() => false),
  restoreSsoSession: vi.fn().mockResolvedValue(undefined),
  getSsoClient: vi.fn(() => ({
    config: { loginMode: "direct" },
    hasSsoSession: vi.fn().mockResolvedValue(false),
    startLogin: vi.fn(),
    logout: vi.fn(),
  })),
}))

const mockedGetApplyStatus = vi.mocked(getApplyStatus)
const mockedGetNotice = vi.mocked(getNotice)
const mockedGetApplicationForm = vi.mocked(getApplicationForm)
const mockedUploadPortfolioFile = vi.mocked(uploadPortfolioFile)
const mockedSubmitApplication = vi.mocked(submitApplicationPreview)
const mockedHasStoredSsoToken = vi.mocked(hasStoredSsoTokenSafely)

const NOTICE = MOCK_OPEN_NOTICE
const APPLY_PATH = "/recruiting/notices/notice-open-1/apply"

async function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  await act(async () =>
    render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>,
    ),
  )
  return router
}

function setUp(status: ApplyStatus = "available") {
  mockedHasStoredSsoToken.mockReturnValue(true)
  mockedGetApplyStatus.mockResolvedValue(status)
  mockedGetNotice.mockResolvedValue(NOTICE)
  // 양식 내용이 바뀌어도 화면 흐름 테스트가 깨지지 않게 #257 mock 양식(2단계)으로 고정한다
  mockedGetApplicationForm.mockImplementation(async (noticeId) =>
    createMockApplicationForm(noticeId),
  )
}

// jsdom에는 PointerEvent가 없어 디자인 시스템의 선택 입력(Base UI)이 클릭을 처리하지 못한다
beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
  if (!("PointerEvent" in window)) {
    Object.defineProperty(window, "PointerEvent", {
      configurable: true,
      value: MouseEvent,
    })
  }
})

afterEach(() => {
  vi.clearAllMocks()
  mockedHasStoredSsoToken.mockReturnValue(false)
})

describe("지원하기 화면 진입", () => {
  it("로그인하지 않았으면 로그인 화면으로 보내고 돌아올 경로를 넘긴다", async () => {
    const router = await renderAt(APPLY_PATH)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
    expect(router.state.location.search).toEqual({ redirect: APPLY_PATH })
  })

  it("이미 지원했으면 공고 화면으로 돌려보낸다", async () => {
    setUp("already-applied")

    const router = await renderAt(APPLY_PATH)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    })
  })

  it("마감된 공고면 공고 화면으로 돌려보낸다", async () => {
    setUp("closed")

    const router = await renderAt(APPLY_PATH)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    })
  })

  it("없는 공고면 찾을 수 없다고 안내한다", async () => {
    setUp()
    mockedGetNotice.mockRejectedValue(new NoticeNotFoundError())

    await renderAt(APPLY_PATH)

    expect(
      await screen.findByText("모집 공고를 찾을 수 없어요."),
    ).toBeInTheDocument()
  })
})

describe("작성 중 다시 조회", () => {
  it("창을 오가거나 네트워크가 다시 붙어도 조회하지 않아 작성한 내용이 남는다", async () => {
    setUp()
    await renderAt(APPLY_PATH)
    fireEvent.click(await screen.findByRole("radio", { name: "Design" }))
    // 다시 조회하면 마감과 오류로 화면이 바뀌는 상황을 만든다
    mockedGetApplyStatus.mockResolvedValue("closed")
    mockedGetNotice.mockRejectedValue(new Error("fail"))
    mockedGetApplicationForm.mockRejectedValue(new Error("fail"))

    await act(async () => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
      onlineManager.setOnline(false)
      onlineManager.setOnline(true)
    })

    expect(mockedGetApplyStatus).toHaveBeenCalledTimes(1)
    expect(mockedGetNotice).toHaveBeenCalledTimes(1)
    expect(mockedGetApplicationForm).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("radio", { name: "Design" })).toBeChecked()
    focusManager.setFocused(undefined)
  })
})

describe("지원서 단계", () => {
  it("첫 단계에 공고 제목과 희망 파트, 공통 문항을 보여 준다", async () => {
    setUp()

    await renderAt(APPLY_PATH)

    // 시안: 제목은 "UMC 11기 정규 모집", 둘째 줄은 학교 이름
    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "UMC 11기 정규 모집",
      }),
    ).toBeInTheDocument()
    expect(screen.getByText("한양대학교 ERICA")).toBeInTheDocument()
    expect(screen.getByText("희망 파트")).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Mobile PE" })).toBeInTheDocument()
    expect(screen.getByText("이름")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "다음 1/2" })).toBeInTheDocument()
  })

  it("다음을 누르면 고른 파트의 문항 단계로 가고 이전으로 돌아온다", async () => {
    setUp()
    await renderAt(APPLY_PATH)

    fireEvent.click(await screen.findByRole("radio", { name: "Design" }))
    fireEvent.click(screen.getByRole("button", { name: "다음 1/2" }))

    expect(
      await screen.findByText("Design 파트에서 해 보고 싶은 일을 적어 주세요."),
    ).toBeInTheDocument()
    expect(
      screen.queryByText("PM 파트에서 해 보고 싶은 일을 적어 주세요."),
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "제출하기" })).toBeInTheDocument()
    expect(screen.getByText("한양대학교 ERICA · Design")).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    expect(
      await screen.findByRole("button", { name: "다음 1/2" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: "Design" })).toBeChecked()
  })

  it("첫 단계에서 이전을 누르면 공고 화면으로 나간다", async () => {
    setUp()
    const router = await renderAt(APPLY_PATH)

    fireEvent.click(await screen.findByRole("button", { name: "이전" }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    })
  })
})

async function goToLastStep() {
  fireEvent.click(await screen.findByRole("radio", { name: "Design" }))
  fireEvent.click(screen.getByRole("button", { name: "다음 1/2" }))
  await screen.findByRole("button", { name: "제출하기" })
}

describe("파트 단계 문항", () => {
  // 지원하기 화면용 mock 양식(4단계)으로 바꿔 파트별 문항을 확인한다
  function useApplyForm() {
    setUp()
    mockedGetApplicationForm.mockImplementation(async (noticeId) =>
      createMockApplyForm(noticeId),
    )
  }

  // 1단계 다음의 2단계에서 희망 파트를 고르고, 그 다음이 파트 단계(3/4)다
  async function goToTrackStep(label: string) {
    fireEvent.click(await screen.findByRole("button", { name: "다음 1/4" }))
    fireEvent.click(await screen.findByRole("radio", { name: label }))
    fireEvent.click(screen.getByRole("button", { name: "다음 2/4" }))
    await screen.findByRole("button", { name: "다음 3/4" })
  }

  const numbers = () =>
    screen.getAllByText(/^0\d$/).map((element) => element.textContent)

  it.each([
    { label: "PM", count: 3 },
    { label: "Design", count: 3 },
    { label: "Web PE", count: 4 },
    { label: "Mobile PE", count: 4 },
  ])(
    "$label를 고르면 헤더 둘째 줄에 그 파트를 보여 주고 문항 $count개를 그린다",
    async ({ label, count }) => {
      useApplyForm()
      await renderAt(APPLY_PATH)

      await goToTrackStep(label)

      expect(
        screen.getByText(`한양대학교 ERICA · ${label}`),
      ).toBeInTheDocument()
      expect(numbers()).toEqual(["01", "02", "03", "04"].slice(0, count))
      // 고르지 않은 파트의 이름은 헤더에 없다
      for (const other of ["PM", "Design", "Web PE", "Mobile PE"]) {
        if (other === label) continue
        expect(
          screen.queryByText(`한양대학교 ERICA · ${other}`),
        ).not.toBeInTheDocument()
      }
    },
  )

  it("Mobile PE는 Web PE 문항과 같은 문항을 보여 주고 장문에 글자 수 칸이 있다", async () => {
    useApplyForm()
    await renderAt(APPLY_PATH)

    await goToTrackStep("Mobile PE")

    expect(
      screen.getByText("코딩 경험 유무 & 개발 경험이 있는 언어를 알려주세요."),
    ).toBeInTheDocument()
    expect(
      screen.getByText("본인의 깃허브 링크를 제출해주세요."),
    ).toBeInTheDocument()
    expect(screen.getByText("0/500")).toBeInTheDocument()
    expect(screen.queryByText(/Web PE/)).not.toBeInTheDocument()
  })

  it("파트를 바꾸면 파트 단계의 문항과 헤더가 그 파트로 바뀐다", async () => {
    useApplyForm()
    await renderAt(APPLY_PATH)
    await goToTrackStep("Design")
    expect(
      screen.getByText("디자인 경험 유무 & 다룰 수 있는 툴을 알려주세요."),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    fireEvent.click(await screen.findByRole("radio", { name: "Web PE" }))
    fireEvent.click(screen.getByRole("button", { name: "다음 2/4" }))
    await screen.findByRole("button", { name: "다음 3/4" })

    expect(
      await screen.findByText(
        "코딩 경험 유무 & 개발 경험이 있는 언어를 알려주세요.",
      ),
    ).toBeInTheDocument()
    expect(
      screen.queryByText("디자인 경험 유무 & 다룰 수 있는 툴을 알려주세요."),
    ).not.toBeInTheDocument()
    expect(screen.getByText("한양대학교 ERICA · Web PE")).toBeInTheDocument()
  })
})

describe("포트폴리오 업로드 중 단계 이동", () => {
  // 파일을 고른 뒤 이전 단계에 다녀온다. 업로드는 돌려준 finish를 부를 때 끝난다
  async function uploadAndComeBack() {
    setUp()
    mockedGetApplicationForm.mockImplementation(async (noticeId) =>
      createMockApplyForm(noticeId),
    )
    let finish = () => {}
    mockedUploadPortfolioFile.mockImplementation(
      (file) =>
        new Promise((resolve) => {
          finish = () => resolve({ fileId: "f1", name: file.name })
        }),
    )
    await renderAt(APPLY_PATH)
    fireEvent.click(await screen.findByRole("button", { name: "다음 1/4" }))
    fireEvent.click(await screen.findByRole("radio", { name: "Mobile PE" }))
    fireEvent.click(screen.getByRole("button", { name: "다음 2/4" }))
    await screen.findByRole("button", { name: "다음 3/4" })

    fireEvent.change(
      document.querySelector('input[type="file"]') as HTMLInputElement,
      {
        target: {
          files: [new File(["x"], "old.pdf", { type: "application/pdf" })],
        },
      },
    )
    expect(mockedUploadPortfolioFile).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    fireEvent.click(await screen.findByRole("button", { name: "다음 2/4" }))
    await screen.findByRole("button", { name: "다음 3/4" })
    return () => act(async () => finish())
  }

  it("그사이 입력한 링크를 늦게 끝난 업로드가 덮어쓰지 않는다", async () => {
    const finishUpload = await uploadAndComeBack()
    const link = "https://example.com/portfolio"
    const input = screen.getByPlaceholderText(PORTFOLIO_PLACEHOLDER)
    fireEvent.change(input, { target: { value: link } })

    await finishUpload()

    expect(screen.queryByText("old.pdf")).not.toBeInTheDocument()
    expect(screen.getByDisplayValue(link)).toBeInTheDocument()
  })

  it("답을 고치지 않았으면 올린 파일이 담긴다", async () => {
    const finishUpload = await uploadAndComeBack()

    await finishUpload()

    expect(await screen.findByText("old.pdf")).toBeInTheDocument()
  })
})

describe("필수 문항 확인", () => {
  it("빠진 필수 문항이 있으면 오류 토스트를 띄우고 확인하기로 그 단계의 문항으로 간다", async () => {
    setUp()
    await renderAt(APPLY_PATH)
    await goToLastStep()

    fireEvent.click(screen.getByRole("button", { name: "제출하기" }))

    const message = await screen.findByText(MISSING_REQUIRED_TOAST_MESSAGE, {
      selector: ".umc-toast__message",
    })
    expect(message.closest(".umc-toast")).toHaveAttribute("data-color", "error")
    expect(screen.queryByText(SUBMIT_CONFIRM_TITLE)).not.toBeInTheDocument()
    expect(mockedSubmitApplication).not.toHaveBeenCalled()

    // 첫 빈 문항은 첫 단계의 이름이다
    fireEvent.click(
      screen.getByText(MISSING_REQUIRED_TOAST_ACTION, {
        selector: ".umc-toast__action",
      }),
    )
    expect(
      await screen.findByRole("button", { name: "다음 1/2" }),
    ).toBeInTheDocument()
    expect(screen.getByText("이름")).toBeInTheDocument()
  })

  it("희망 파트를 고르지 않고 파트 단계로 가려 하면 같은 토스트를 띄우고 이동하지 않는다", async () => {
    setUp()
    await renderAt(APPLY_PATH)

    fireEvent.click(await screen.findByRole("button", { name: "다음 1/2" }))

    expect(
      await screen.findByText(MISSING_REQUIRED_TOAST_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "다음 1/2" })).toBeInTheDocument()
  })
})

describe("지원서 제출", () => {
  async function fillRequired() {
    fireEvent.click(await screen.findByRole("radio", { name: "Design" }))
    const [name] = screen.getAllByRole("textbox")
    fireEvent.change(name as HTMLElement, { target: { value: "이름" } })
    fireEvent.change(screen.getByRole("textbox", { name: "지원 동기" }), {
      target: { value: "동기" },
    })
    fireEvent.click(
      screen.getAllByRole("button", {
        name: /09:00 ~ 09:30/,
      })[0] as HTMLElement,
    )
    fireEvent.click(screen.getByRole("button", { name: "다음 1/2" }))
    fireEvent.change(await screen.findByRole("textbox"), {
      target: { value: "Design 답" },
    })
  }

  it("확인 모달에서 제출하면 고른 파트의 답만 보내고 완료 화면으로 간다", async () => {
    setUp()
    mockedSubmitApplication.mockResolvedValue({
      applicationId: "a1",
      applicationState: "SUBMITTED",
      appliedTrack: "DESIGN",
    })
    const router = await renderAt(APPLY_PATH)
    await fillRequired()

    fireEvent.click(screen.getByRole("button", { name: "제출하기" }))

    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText(SUBMIT_CONFIRM_TITLE)).toBeInTheDocument()
    expect(within(dialog).getByText(NOTICE?.title ?? "")).toBeInTheDocument()
    expect(within(dialog).getByText("Design")).toBeInTheDocument()
    expect(mockedSubmitApplication).not.toHaveBeenCalled()

    fireEvent.click(
      within(dialog).getByRole("button", { name: SUBMIT_CONFIRM_LABEL }),
    )

    await waitFor(() =>
      expect(mockedSubmitApplication).toHaveBeenCalledTimes(1),
    )
    const request = mockedSubmitApplication.mock.calls[0]?.[0]
    expect(request?.noticeId).toBe("notice-open-1")
    expect(request?.firstChoice).toBe("DESIGN")
    expect(request?.answers.map((answer) => answer.questionId)).toEqual([
      "101",
      "103",
      "106",
      "301",
    ])

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${APPLY_PATH}/complete`)
    })
    expect(router.state.location.search).toEqual({ part: "DESIGN" })
    expect(
      await screen.findByText("Design 파트 지원서가 정상적으로 제출되었어요."),
    ).toBeInTheDocument()
  })

  it("모달의 닫기를 누르면 제출하지 않는다", async () => {
    setUp()
    await renderAt(APPLY_PATH)
    await fillRequired()

    fireEvent.click(screen.getByRole("button", { name: "제출하기" }))
    const dialog = await screen.findByRole("alertdialog")
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }))

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    )
    expect(mockedSubmitApplication).not.toHaveBeenCalled()
  })

  it("제출이 실패하면 오류 토스트를 띄우고 제출하기 버튼을 다시 쓸 수 있다", async () => {
    setUp()
    mockedSubmitApplication.mockRejectedValue(new Error("fail"))
    await renderAt(APPLY_PATH)
    await fillRequired()

    fireEvent.click(screen.getByRole("button", { name: "제출하기" }))
    const dialog = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialog).getByRole("button", { name: SUBMIT_CONFIRM_LABEL }),
    )

    expect(
      await screen.findByText(SUBMIT_FAILED_TOAST_MESSAGE, {
        selector: ".umc-toast__message",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "제출하기" }),
    ).not.toHaveAttribute("data-loading")
  })
})

describe("지원서 제출 완료 화면", () => {
  const COMPLETE_PATH = `${APPLY_PATH}/complete?part=PLAN`

  it("로그인하지 않았으면 로그인 화면으로 보낸다", async () => {
    const router = await renderAt(COMPLETE_PATH)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
  })

  it("제목과 제출한 파트, 안내, 모집 일정을 보여 준다", async () => {
    setUp()

    await renderAt(COMPLETE_PATH)

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "지원서 제출 완료",
      }),
    ).toBeInTheDocument()
    expect(
      await screen.findByText("PM 파트 지원서가 정상적으로 제출되었어요."),
    ).toBeInTheDocument()
    expect(screen.getByText("서류 모집 기간")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "내 지원서 보기" }),
    ).toBeInTheDocument()
    const nav = screen.getByRole("navigation", { name: "브레드크럼" })
    expect(
      within(nav)
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["모집 공고", "진행 중인 공고", "지원하기", "지원서 제출 완료"])
  })

  it("이전을 누르면 진행 중인 공고로 간다", async () => {
    setUp()
    const router = await renderAt(COMPLETE_PATH)

    fireEvent.click(await screen.findByRole("button", { name: "이전" }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    })
  })

  it("내 지원서 보기를 누르면 내 지원서 목록으로 간다", async () => {
    setUp()
    const router = await renderAt(COMPLETE_PATH)

    fireEvent.click(
      await screen.findByRole("button", { name: "내 지원서 보기" }),
    )

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/applications")
    })
  })

  it.each(["UNKNOWN", "__proto__", "constructor"])(
    "알 수 없는 파트 값 %s는 무시한다",
    async (part) => {
      setUp()

      await renderAt(`${APPLY_PATH}/complete?part=${part}`)

      expect(
        await screen.findByText("지원서가 정상적으로 제출되었어요."),
      ).toBeInTheDocument()
    },
  )
})

describe("작성 중 페이지 이탈", () => {
  it("작성한 내용이 있으면 이전을 눌렀을 때 확인 모달을 띄우고 계속 작성하기로 머문다", async () => {
    setUp()
    const router = await renderAt(APPLY_PATH)

    fireEvent.click(await screen.findByRole("radio", { name: "Design" }))
    fireEvent.click(screen.getByRole("button", { name: "이전" }))

    const dialog = await screen.findByRole("alertdialog")
    expect(within(dialog).getByText(LEAVE_DIALOG_TITLE)).toBeInTheDocument()
    expect(
      within(dialog).getByText(LEAVE_DIALOG_DESCRIPTION),
    ).toBeInTheDocument()

    fireEvent.click(
      within(dialog).getByRole("button", { name: LEAVE_DIALOG_STAY_LABEL }),
    )

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    )
    expect(router.state.location.pathname).toBe(APPLY_PATH)
    expect(screen.getByRole("radio", { name: "Design" })).toBeChecked()
  })

  it("나가기를 누르면 공고 화면으로 나간다", async () => {
    setUp()
    const router = await renderAt(APPLY_PATH)

    fireEvent.click(await screen.findByRole("radio", { name: "Design" }))
    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    const dialog = await screen.findByRole("alertdialog")
    fireEvent.click(
      within(dialog).getByRole("button", { name: LEAVE_DIALOG_LEAVE_LABEL }),
    )

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    })
  })

  it("작성한 내용이 없으면 확인 없이 나간다", async () => {
    setUp()
    const router = await renderAt(APPLY_PATH)

    fireEvent.click(await screen.findByRole("button", { name: "이전" }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    })
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })
})
