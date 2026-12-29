import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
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
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest"

import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import {
  getApplyStatus,
  getClosedNotices,
  getNotice,
  getOpenNotice,
  getPublicNotices,
  NoticeNotFoundError,
} from "@/api/notice.api"
import {
  type ApplyStatus,
  type NoticeDetail,
  type PublicNoticePage,
} from "@/api/notice.types"
import { hasStoredSsoTokenSafely } from "@/auth/sso-client"
import { routeTree } from "@/routeTree.gen"

import { APPLY_CLOSED_TOAST_MESSAGE } from "./OpenNoticeView"

vi.mock("@/api/notice.api", () => ({
  NoticeNotFoundError: class extends Error {},
  getPublicNotices: vi.fn(),
  getOpenNotice: vi.fn(),
  getClosedNotices: vi.fn(),
  getNotice: vi.fn(),
  getApplyStatus: vi.fn(),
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

const mockedGetPublicNotices = vi.mocked(getPublicNotices)
const mockedGetOpenNotice = vi.mocked(getOpenNotice)
const mockedGetNotice = vi.mocked(getNotice)
const mockedGetMe = vi.mocked(memberApi.getMeIfSignedIn)
const mockedGetClosedNotices = vi.mocked(getClosedNotices)
const mockedGetApplyStatus = vi.mocked(getApplyStatus)
const mockedHasStoredSsoToken = vi.mocked(hasStoredSsoTokenSafely)

const SAMPLE_ME: MyInfo = {
  id: "1",
  name: "홍길동",
  nickname: "길동",
  schoolId: "401",
  schoolName: "한양대학교 ERICA",
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: null,
  challengerRoles: [],
}

function signIn() {
  mockedHasStoredSsoToken.mockReturnValue(true)
  mockedGetMe.mockResolvedValue(SAMPLE_ME)
}

function makePublicPage(
  overrides: Partial<PublicNoticePage> = {},
): PublicNoticePage {
  return {
    generation: 11,
    notices: [
      makeNotice({ noticeId: "p-1", title: "가천대 UMC 11기 정규 모집" }),
      makeNotice({ noticeId: "p-2", title: "중앙대학교 UMC 11기 정규 모집" }),
    ],
    page: 1,
    totalPages: 1,
    ...overrides,
  }
}

function makeNotice(overrides: Partial<NoticeDetail> = {}): NoticeDetail {
  return {
    noticeId: "notice-1",
    title: "한양대학교 ERICA UMC 11기 정규 모집",
    parts: ["pm", "design", "web-pe", "mobile-pe"],
    createdAt: "2026-10-10T09:00:00+09:00",
    schoolName: "한양대학교 ERICA",
    announcement: "지원 방법\n공고를 확인한 뒤 지원하면 됩니다.",
    schoolLogoImageUrl: null,
    documentStartAt: "2026-10-14T09:00:00+09:00",
    documentEndAt: "2026-10-20T23:59:00+09:00",
    documentResultPublishedAt: "2026-10-22T14:00:00+09:00",
    interviewStartAt: "2026-10-24T09:00:00+09:00",
    interviewEndAt: "2026-10-28T23:59:00+09:00",
    finalResultPublishedAt: "2026-10-29T14:00:00+09:00",
    ...overrides,
  }
}

async function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
    trailingSlash: "never",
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

function getBreadcrumbLabels() {
  const nav = screen.getByRole("navigation", { name: "브레드크럼" })
  return within(nav)
    .getAllByRole("listitem")
    .map((item) => item.textContent)
}

beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  vi.clearAllMocks()
  mockedHasStoredSsoToken.mockReturnValue(false)
  mockedGetMe.mockResolvedValue(null)
})

describe("지원자 라우트와 레이아웃", () => {
  it("/recruiting 진입 시 지원 방법 화면으로 리다이렉트한다", async () => {
    const router = await renderAt("/recruiting")

    expect(router.state.location.pathname).toBe("/recruiting/guide")
    expect(
      await screen.findByRole("heading", { level: 1, name: "지원 방법" }),
    ).toBeInTheDocument()
  })

  it("/recruiting/notices 진입 시 진행 중인 공고로 리다이렉트한다", async () => {
    mockedGetPublicNotices.mockResolvedValue(makePublicPage())

    const router = await renderAt("/recruiting/notices")

    expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    expect(
      await screen.findByRole("heading", { level: 1, name: "진행 중인 공고" }),
    ).toBeInTheDocument()
  })

  it("지원자 헤더에는 운영진 상단 탭이 없고 사이드바와 브레드크럼이 맞게 표시된다", async () => {
    mockedGetPublicNotices.mockResolvedValue(makePublicPage())

    await renderAt("/recruiting/notices/open")

    expect(
      await screen.findByRole("heading", { level: 1, name: "진행 중인 공고" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("navigation", { name: "메인 내비게이션" }),
    ).not.toBeInTheDocument()
    const sidebar = screen.getByRole("navigation", { name: "UMC 11th" })
    expect(sidebar).toHaveAttribute("aria-label", "지원자 메뉴")
    expect(within(sidebar).getByText("UMC 11th")).toBeInTheDocument()
    expect(
      within(sidebar).getByRole("link", { name: "지원 방법" }),
    ).toHaveAttribute("href", "/recruiting/guide")
    expect(
      within(sidebar).getByRole("link", { name: "진행 중인 공고" }),
    ).toHaveAttribute("href", "/recruiting/notices/open")
    expect(
      within(sidebar).getByRole("link", { name: "마감된 공고" }),
    ).toHaveAttribute("href", "/recruiting/notices/closed")
    expect(
      within(sidebar).getByRole("link", { name: "내 지원서" }),
    ).toHaveAttribute("href", "/recruiting/applications")
    expect(getBreadcrumbLabels()).toEqual(["모집 공고", "진행 중인 공고"])
  })
})

describe("진행 중인 공고 화면 (로그인)", () => {
  beforeEach(signIn)

  it("공고가 없으면 빈 상태 안내만 보여 주고 지원하기 버튼은 숨긴다", async () => {
    mockedGetOpenNotice.mockResolvedValue({ generation: 11, notice: null })

    await renderAt("/recruiting/notices/open")

    expect(
      await screen.findByText("진행 중인 모집 공고가 없어요."),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "지원하기" }),
    ).not.toBeInTheDocument()
  })

  it("공고가 있으면 상세 카드와 일정·지원하기 버튼을 보여 준다", async () => {
    mockedGetOpenNotice.mockResolvedValue({
      generation: 11,
      notice: makeNotice(),
    })

    await renderAt("/recruiting/notices/open")

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "한양대학교 ERICA UMC 11기 정규 모집",
      }),
    ).toBeInTheDocument()
    expect(screen.getByText("작성 일자 : 2026.10.10")).toBeInTheDocument()
    expect(
      screen.getByText(/공고를 확인한 뒤 지원하면 됩니다\./),
    ).toHaveTextContent("지원 방법 공고를 확인한 뒤 지원하면 됩니다.")
    expect(screen.getByText("2026. 10. 14 (수)")).toBeInTheDocument()
    expect(screen.getByText("2026. 10. 29 (목)")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "지원하기" })).toBeInTheDocument()
  })

  it("일정의 각 dt는 바로 위 div를 거쳐 dl 안에 놓인다", async () => {
    mockedGetOpenNotice.mockResolvedValue({
      generation: 11,
      notice: makeNotice(),
    })

    await renderAt("/recruiting/notices/open")

    const labels = [
      "서류 모집 기간",
      "서류 결과 발표",
      "면접 진행 기간",
      "면접 결과 발표",
    ]
    for (const label of labels) {
      const dt = await screen.findByText(label)
      expect(dt.tagName).toBe("DT")
      expect(dt.parentElement?.tagName).toBe("DIV")
      expect(dt.parentElement?.parentElement?.tagName).toBe("DL")
    }
  })

  it("화면을 열어 둔 사이 세션이 끝났으면 API를 부르지 않고 로그인 화면으로 이동한다", async () => {
    mockedGetOpenNotice.mockResolvedValue({
      generation: 11,
      notice: makeNotice(),
    })

    const router = await renderAt("/recruiting/notices/open")
    const applyButton = await screen.findByRole("button", { name: "지원하기" })
    mockedHasStoredSsoToken.mockReturnValue(false)
    fireEvent.click(applyButton)

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
    expect(router.state.location.search).toEqual({
      redirect: "/recruiting/notices/open",
    })
    expect(mockedGetApplyStatus).not.toHaveBeenCalled()
  })

  it("로그인 상태에서 지원 가능이면 지원서 작성 화면으로 이동한다", async () => {
    mockedGetOpenNotice.mockResolvedValue({
      generation: 11,
      notice: makeNotice({ noticeId: "notice-42" }),
    })
    mockedGetApplyStatus.mockResolvedValue("available")
    mockedGetNotice.mockResolvedValue(makeNotice({ noticeId: "notice-42" }))

    const router = await renderAt("/recruiting/notices/open")

    fireEvent.click(await screen.findByRole("button", { name: "지원하기" }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/recruiting/notices/notice-42/apply",
      )
    })
    expect(
      await screen.findByRole("heading", { level: 1, name: "지원하기" }),
    ).toBeInTheDocument()
    expect(getBreadcrumbLabels()).toEqual([
      "모집 공고",
      "진행 중인 공고",
      "지원하기",
    ])
    const breadcrumbNav = screen.getByRole("navigation", { name: "브레드크럼" })
    expect(
      within(breadcrumbNav).getByRole("link", { name: "진행 중인 공고" }),
    ).toHaveAttribute("href", "/recruiting/notices/open")
  })

  it("이미 지원한 상태이면 안내 다이얼로그를 띄우고 확인하면 내 지원서로 이동한다", async () => {
    mockedGetOpenNotice.mockResolvedValue({
      generation: 11,
      notice: makeNotice(),
    })
    mockedGetApplyStatus.mockResolvedValue("already-applied")

    const router = await renderAt("/recruiting/notices/open")

    fireEvent.click(await screen.findByRole("button", { name: "지원하기" }))

    expect(
      await screen.findByText("이미 제출한 지원서가 있어요."),
    ).toBeInTheDocument()
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "내 지원서에서 지원 내역을 확인할 수 있어요.",
    )
    expect(screen.getByRole("button", { name: "닫기" })).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "내 지원서 보기" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/applications")
    })
  })

  it("마감된 상태이면 오류 토스트를 띄운다", async () => {
    mockedGetOpenNotice.mockResolvedValue({
      generation: 11,
      notice: makeNotice(),
    })
    mockedGetApplyStatus.mockResolvedValue("closed")

    await renderAt("/recruiting/notices/open")

    fireEvent.click(await screen.findByRole("button", { name: "지원하기" }))

    const message = await screen.findByText(APPLY_CLOSED_TOAST_MESSAGE, {
      selector: ".umc-toast__message",
    })
    expect(message).toBeInTheDocument()
    expect(message.closest(".umc-toast")).toHaveAttribute("data-color", "error")
  })

  it("지원 가능 여부 확인 중에는 버튼에 로딩 상태를 표시한다", async () => {
    let resolveStatus: ((status: ApplyStatus) => void) | undefined
    mockedGetOpenNotice.mockResolvedValue({
      generation: 11,
      notice: makeNotice(),
    })
    mockedGetApplyStatus.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveStatus = resolve
        }),
    )

    const router = await renderAt("/recruiting/notices/open")

    const applyButton = await screen.findByRole("button", { name: "지원하기" })
    fireEvent.click(applyButton)

    await waitFor(() => {
      expect(applyButton).toHaveAttribute("data-loading")
    })

    await act(async () => {
      resolveStatus?.("available")
    })

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        "/recruiting/notices/notice-1/apply",
      )
    })
  })
})

describe("마감된 공고 화면 (로그인)", () => {
  beforeEach(signIn)

  it("공고가 없으면 빈 상태 안내를 보여 준다", async () => {
    mockedGetClosedNotices.mockResolvedValue({ generation: 11, notices: [] })

    await renderAt("/recruiting/notices/closed")

    expect(
      await screen.findByText("마감된 모집 공고가 없어요."),
    ).toBeInTheDocument()
    expect(getBreadcrumbLabels()).toEqual(["모집 공고", "마감된 공고"])
  })

  it("공고가 1건이면 본문과 비활성 지원하기를 보여 주고 이전 버튼은 두지 않는다", async () => {
    mockedGetClosedNotices.mockResolvedValue({
      generation: 11,
      notices: [makeNotice()],
    })
    mockedGetNotice.mockResolvedValue(makeNotice())

    await renderAt("/recruiting/notices/closed")

    expect(
      await screen.findByText("작성 일자 : 2026.10.10"),
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "지원하기" })).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: "이전" }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText("모집 마감")).not.toBeInTheDocument()
  })

  it("공고가 2건 이상이면 목록에서 상세를 열고 이전으로 돌아온다", async () => {
    const second = makeNotice({
      noticeId: "closed-2",
      title: "한양대학교 ERICA UMC 11기 추가 모집 1차",
    })
    mockedGetClosedNotices.mockResolvedValue({
      generation: 11,
      notices: [makeNotice({ noticeId: "closed-1" }), second],
    })
    mockedGetNotice.mockResolvedValue(second)

    const router = await renderAt("/recruiting/notices/closed")

    const link = await screen.findByRole("link", { name: second.title })
    expect(screen.getAllByText("모집 마감")).toHaveLength(2)
    expect(screen.getAllByText("2026-10-14 09:00 ~ 10-20 23:59")).toHaveLength(
      2,
    )
    expect(screen.queryByText(/작성 일자/)).not.toBeInTheDocument()

    fireEvent.click(link)
    expect(
      await screen.findByText("작성 일자 : 2026.10.10"),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(
      "/recruiting/notices/closed/closed-2",
    )
    expect(mockedGetNotice).toHaveBeenCalledWith("closed-2")
    expect(getBreadcrumbLabels()).toEqual(["모집 공고", "마감된 공고"])
    expect(screen.getByRole("button", { name: "지원하기" })).toBeDisabled()

    fireEvent.click(screen.getByRole("button", { name: "이전" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/closed")
    })
  })

  it("없는 공고 주소면 안내와 이전 버튼만 보여 준다", async () => {
    mockedGetNotice.mockRejectedValue(new NoticeNotFoundError())

    await renderAt("/recruiting/notices/closed/unknown")

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "공고를 찾을 수 없어요.",
    )
    expect(screen.getByRole("button", { name: "이전" })).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "지원하기" }),
    ).not.toBeInTheDocument()
  })

  it("면접이 없는 모집이면 면접 진행 기간을 숨긴다", async () => {
    mockedGetNotice.mockResolvedValue(
      makeNotice({ interviewStartAt: null, interviewEndAt: null }),
    )

    await renderAt("/recruiting/notices/closed/notice-1")

    expect(await screen.findByText("서류 결과 발표")).toBeInTheDocument()
    expect(screen.queryByText("면접 진행 기간")).not.toBeInTheDocument()
    expect(screen.queryByText("면접 결과 발표")).not.toBeInTheDocument()
  })
})

describe("비로그인 공고 목록", () => {
  it.each([
    { status: "open", path: "/recruiting/notices/open", tag: "모집 중" },
    { status: "closed", path: "/recruiting/notices/closed", tag: "모집 마감" },
  ])(
    "$path는 여러 학교의 공고를 $tag 태그와 함께 보여 준다",
    async ({ status, path, tag }) => {
      mockedGetPublicNotices.mockResolvedValue(makePublicPage())

      await renderAt(path)

      expect(
        await screen.findByRole("button", {
          name: "가천대 UMC 11기 정규 모집",
        }),
      ).toBeInTheDocument()
      expect(screen.getAllByText(tag)).toHaveLength(2)
      expect(mockedGetPublicNotices).toHaveBeenCalledWith(status, 1)
      expect(mockedGetOpenNotice).not.toHaveBeenCalled()
      expect(mockedGetClosedNotices).not.toHaveBeenCalled()
      // 한 페이지뿐이면 페이지 이동을 두지 않는다
      expect(
        screen.queryByRole("navigation", { name: "페이지 이동" }),
      ).not.toBeInTheDocument()
    },
  )

  it("공고가 없으면 빈 상태 안내를 보여 준다", async () => {
    mockedGetPublicNotices.mockResolvedValue(
      makePublicPage({ notices: [], totalPages: 0 }),
    )

    await renderAt("/recruiting/notices/open")

    expect(
      await screen.findByText("진행 중인 모집 공고가 없어요."),
    ).toBeInTheDocument()
  })

  it("페이지를 바꾸면 주소에 남기고 그 페이지를 조회한다", async () => {
    mockedGetPublicNotices.mockImplementation(async (_status, page) =>
      makePublicPage({ page, totalPages: 3 }),
    )

    const router = await renderAt("/recruiting/notices/open")

    fireEvent.click(await screen.findByRole("button", { name: "2페이지" }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({ page: 2 })
    })
    expect(mockedGetPublicNotices).toHaveBeenLastCalledWith("open", 2)

    fireEvent.click(await screen.findByRole("button", { name: "1페이지" }))
    await waitFor(() => {
      expect(router.state.location.search).toEqual({})
    })
  })

  it("공고를 누르면 로그인 안내를 띄우고 로그인하면 보던 목록으로 돌아오게 한다", async () => {
    mockedGetPublicNotices.mockImplementation(async (_status, page) =>
      makePublicPage({ page, totalPages: 3 }),
    )

    const router = await renderAt("/recruiting/notices/closed?page=2")
    const card = await screen.findByRole("button", {
      name: "가천대 UMC 11기 정규 모집",
    })

    fireEvent.click(card)
    expect(
      await screen.findByText("로그인이 필요한 서비스예요."),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole("button", { name: "닫기" }))
    await waitFor(() => {
      expect(
        screen.queryByText("로그인이 필요한 서비스예요."),
      ).not.toBeInTheDocument()
    })
    expect(router.state.location.pathname).toBe("/recruiting/notices/closed")

    fireEvent.click(card)
    fireEvent.click(await screen.findByRole("button", { name: "로그인하기" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
    expect(router.state.location.search).toEqual({
      redirect: "/recruiting/notices/closed?page=2",
    })
  })

  it("마감 공고 상세 주소로 바로 들어오면 로그인 화면으로 보낸다", async () => {
    const router = await renderAt("/recruiting/notices/closed/closed-2")

    expect(router.state.location.pathname).toBe("/login")
    expect(router.state.location.search).toEqual({
      redirect: "/recruiting/notices/closed/closed-2",
    })
    expect(mockedGetNotice).not.toHaveBeenCalled()
  })

  it("토큰이 있어도 내 정보 조회가 실패하면 마감 공고 상세 대신 목록으로 보낸다", async () => {
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetMe.mockRejectedValue(new Error("network"))

    const router = await renderAt("/recruiting/notices/closed/closed-2")

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/recruiting/notices/closed")
    })
    expect(mockedGetNotice).not.toHaveBeenCalled()
  })
})

describe("로그인 확인 중", () => {
  it("마감 공고 상세는 내 정보 응답이 온 뒤에 본문을 조회한다", async () => {
    let resolveMe: ((me: MyInfo | null) => void) | undefined
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetMe.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMe = resolve
        }),
    )
    mockedGetNotice.mockResolvedValue(makeNotice())

    await renderAt("/recruiting/notices/closed/closed-2")

    expect(screen.getByRole("status")).toHaveTextContent(
      "마감된 공고를 불러오고 있어요.",
    )
    expect(mockedGetNotice).not.toHaveBeenCalled()

    await act(async () => {
      resolveMe?.(SAMPLE_ME)
    })
    expect(
      await screen.findByRole("button", { name: "지원하기" }),
    ).toBeDisabled()
    expect(mockedGetNotice).toHaveBeenCalledWith("closed-2")
  })

  it("내 정보 응답이 오기 전에는 비로그인 목록도 내 학교 공고도 조회하지 않는다", async () => {
    let resolveMe: ((me: MyInfo | null) => void) | undefined
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetMe.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMe = resolve
        }),
    )
    mockedGetOpenNotice.mockResolvedValue({
      generation: 11,
      notice: makeNotice(),
    })

    await renderAt("/recruiting/notices/open")

    expect(screen.getByRole("status")).toHaveTextContent(
      "모집 공고를 불러오고 있어요.",
    )
    expect(mockedGetPublicNotices).not.toHaveBeenCalled()
    expect(mockedGetOpenNotice).not.toHaveBeenCalled()

    await act(async () => {
      resolveMe?.(SAMPLE_ME)
    })
    expect(
      await screen.findByRole("button", { name: "지원하기" }),
    ).toBeInTheDocument()
    expect(mockedGetPublicNotices).not.toHaveBeenCalled()
  })
})
