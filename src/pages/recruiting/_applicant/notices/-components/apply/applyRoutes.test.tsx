import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { getApplyStatus, getNotice } from "@/api/notice.api"
import { MOCK_OPEN_NOTICE } from "@/api/notice.mock"
import { type ApplyStatus } from "@/api/notice.types"
import { hasStoredSsoTokenSafely } from "@/auth/sso-client"
import { routeTree } from "@/routeTree.gen"

vi.mock("@/api/notice.api", () => ({
  NoticeNotFoundError: class extends Error {},
  getOpenNotice: vi.fn().mockResolvedValue(null),
  getClosedNotices: vi.fn().mockResolvedValue([]),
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
})

describe("지원서 단계", () => {
  it("첫 단계에 공고 제목과 희망 파트, 공통 문항을 보여 준다", async () => {
    setUp()

    await renderAt(APPLY_PATH)

    expect(
      await screen.findByRole("heading", { level: 2, name: NOTICE?.title }),
    ).toBeInTheDocument()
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
