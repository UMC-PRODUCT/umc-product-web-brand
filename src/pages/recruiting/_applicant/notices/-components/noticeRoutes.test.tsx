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
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import {
  getApplyStatus,
  getClosedNotices,
  getOpenNotices,
} from "@/api/notice.api"
import { type ApplyStatus, type RecruitmentNotice } from "@/api/notice.types"
import { hasStoredSsoTokenSafely } from "@/auth/sso-client"
import { routeTree } from "@/routeTree.gen"

import { APPLY_CLOSED_TOAST_MESSAGE } from "./OpenNoticeView"

vi.mock("@/api/notice.api", () => ({
  getOpenNotices: vi.fn(),
  getClosedNotices: vi.fn(),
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

const mockedGetOpenNotices = vi.mocked(getOpenNotices)
const mockedGetClosedNotices = vi.mocked(getClosedNotices)
const mockedGetApplyStatus = vi.mocked(getApplyStatus)
const mockedHasStoredSsoToken = vi.mocked(hasStoredSsoTokenSafely)

function makeNotice(
  overrides: Partial<RecruitmentNotice> = {},
): RecruitmentNotice {
  return {
    noticeId: "notice-1",
    title: "한양대학교 ERICA UMC 11기 정규 모집",
    parts: ["pm", "design", "web-pe", "mobile-pe"],
    createdAt: "2026-10-10T09:00:00+09:00",
    sections: [
      {
        title: "지원 방법",
        lines: [
          "프로젝트 목록에서 각 프로젝트 내용 확인 및 기획안 확인 후, 지원하면 됩니다.",
        ],
      },
    ],
    schedule: {
      documentStart: "2026-10-14T09:00:00+09:00",
      documentEnd: "2026-10-20T23:59:00+09:00",
      documentResult: "2026-10-22T14:00:00+09:00",
      interviewStart: "2026-10-24T09:00:00+09:00",
      interviewEnd: "2026-10-28T23:59:00+09:00",
      interviewResult: "2026-10-29T14:00:00+09:00",
    },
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
    mockedGetOpenNotices.mockResolvedValue([])

    const router = await renderAt("/recruiting/notices")

    expect(router.state.location.pathname).toBe("/recruiting/notices/open")
    expect(
      await screen.findByRole("heading", { level: 1, name: "진행 중인 공고" }),
    ).toBeInTheDocument()
  })

  it("지원자 헤더에는 운영진 상단 탭이 없고 사이드바와 브레드크럼이 맞게 표시된다", async () => {
    mockedGetOpenNotices.mockResolvedValue([makeNotice()])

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
    expect(getBreadcrumbLabels()).toEqual(["모집 공고", "진행 중인 공고"])
  })
})

describe("진행 중인 공고 화면", () => {
  it("공고가 없으면 빈 상태 안내만 보여 주고 지원하기 버튼은 숨긴다", async () => {
    mockedGetOpenNotices.mockResolvedValue([])

    await renderAt("/recruiting/notices/open")

    expect(
      await screen.findByText("진행 중인 모집 공고가 없어요."),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "지원하기" }),
    ).not.toBeInTheDocument()
  })

  it("공고가 있으면 상세 카드와 일정·지원하기 버튼을 보여 준다", async () => {
    mockedGetOpenNotices.mockResolvedValue([makeNotice()])

    await renderAt("/recruiting/notices/open")

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "한양대학교 ERICA UMC 11기 정규 모집",
      }),
    ).toBeInTheDocument()
    expect(screen.getByText("작성 일자 : 2026.10.10")).toBeInTheDocument()
    expect(screen.getByText("2026. 10. 14 (수)")).toBeInTheDocument()
    expect(screen.getByText("2026. 10. 29 (목)")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "지원하기" })).toBeInTheDocument()
  })

  it("일정의 각 dt는 바로 위 div를 거쳐 dl 안에 놓인다", async () => {
    mockedGetOpenNotices.mockResolvedValue([makeNotice()])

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

  it("비로그인 상태에서 지원하기를 누르면 API를 부르지 않고 로그인 화면으로 이동한다", async () => {
    mockedHasStoredSsoToken.mockReturnValue(false)
    mockedGetOpenNotices.mockResolvedValue([makeNotice()])

    const router = await renderAt("/recruiting/notices/open")

    fireEvent.click(await screen.findByRole("button", { name: "지원하기" }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
    expect(router.state.location.search).toEqual({
      redirect: "/recruiting/notices/open",
    })
    expect(mockedGetApplyStatus).not.toHaveBeenCalled()
  })

  it("로그인 상태에서 지원 가능이면 지원서 작성 화면으로 이동한다", async () => {
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetOpenNotices.mockResolvedValue([
      makeNotice({ noticeId: "notice-42" }),
    ])
    mockedGetApplyStatus.mockResolvedValue("available")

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

  it("이미 지원한 상태이면 안내 다이얼로그를 띄우고 확인 시 닫는다", async () => {
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetOpenNotices.mockResolvedValue([makeNotice()])
    mockedGetApplyStatus.mockResolvedValue("already-applied")

    await renderAt("/recruiting/notices/open")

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
      expect(
        screen.queryByText("이미 제출한 지원서가 있어요."),
      ).not.toBeInTheDocument()
    })
  })

  it("마감된 상태이면 오류 토스트를 띄운다", async () => {
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetOpenNotices.mockResolvedValue([makeNotice()])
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
    mockedHasStoredSsoToken.mockReturnValue(true)
    mockedGetOpenNotices.mockResolvedValue([makeNotice()])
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

describe("마감된 공고 화면", () => {
  it("공고가 없으면 빈 상태 안내를 보여 준다", async () => {
    mockedGetClosedNotices.mockResolvedValue([])

    await renderAt("/recruiting/notices/closed")

    expect(
      await screen.findByText("마감된 모집 공고가 없어요."),
    ).toBeInTheDocument()
    expect(getBreadcrumbLabels()).toEqual(["모집 공고", "마감된 공고"])
  })

  it("공고가 1건이면 상세 카드를 지원하기 버튼 없이 보여 준다", async () => {
    mockedGetClosedNotices.mockResolvedValue([makeNotice()])

    await renderAt("/recruiting/notices/closed")

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "한양대학교 ERICA UMC 11기 정규 모집",
      }),
    ).toBeInTheDocument()
    expect(screen.getByText("작성 일자 : 2026.10.10")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "지원하기" }),
    ).not.toBeInTheDocument()
    expect(screen.queryByText("모집 마감")).not.toBeInTheDocument()
  })

  it("공고가 2건 이상이면 목록 카드로 보여 준다", async () => {
    mockedGetClosedNotices.mockResolvedValue([
      makeNotice({
        noticeId: "closed-1",
        title: "한양대학교 ERICA UMC 11기 정규 모집",
      }),
      makeNotice({
        noticeId: "closed-2",
        title: "한양대학교 ERICA UMC 11기 추가 모집 1차",
      }),
      makeNotice({
        noticeId: "closed-3",
        title: "한양대학교 ERICA UMC 11기 추가 모집 2차",
      }),
    ])

    await renderAt("/recruiting/notices/closed")

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: "한양대학교 ERICA UMC 11기 정규 모집",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "한양대학교 ERICA UMC 11기 추가 모집 1차",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "한양대학교 ERICA UMC 11기 추가 모집 2차",
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByText("모집 마감")).toHaveLength(3)
    expect(screen.getAllByText("2026-10-14 09:00 ~ 10-20 23:59")).toHaveLength(
      3,
    )
    expect(screen.queryByText(/작성 일자/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "지원하기" }),
    ).not.toBeInTheDocument()
  })
})
