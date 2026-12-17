import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { LinkProvider } from "@umc-product/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import { getSsoClient, hasStoredSsoTokenSafely } from "@/auth/sso-client"

import { ApplicantHeader } from "./ApplicantHeader"
import { RouterLink } from "./RouterLink"

vi.mock("@/auth/sso-client", () => ({
  getSsoClient: vi.fn(),
  hasStoredSsoTokenSafely: vi.fn(() => false),
}))

vi.mock("@/api/member.api", () => ({
  memberApi: {
    getMeIfSignedIn: vi.fn(),
  },
}))

const mockedGetSsoClient = vi.mocked(getSsoClient)
const mockedHasStoredSsoTokenSafely = vi.mocked(hasStoredSsoTokenSafely)
const mockedGetMeIfSignedIn = vi.mocked(memberApi.getMeIfSignedIn)

const SAMPLE_ME: MyInfo = {
  id: "1",
  name: "홍길동",
  nickname: "길동",
  schoolId: "401",
  schoolName: "한양대학교 ERICA",
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: {
    gisuId: "11",
    generation: "11",
    isAdmin: false,
    roleTypes: [],
  },
  challengerRoles: [],
}

async function renderHeader(initialPath = "/recruiting/notices/open") {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const rootRoute = createRootRoute({
    component: () => (
      <LinkProvider component={RouterLink}>
        <Outlet />
      </LinkProvider>
    ),
  })
  const noticesRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/recruiting/notices/open",
    component: () => <ApplicantHeader />,
  })
  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/login",
    component: () => <div>로그인 화면</div>,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([noticesRoute, loginRoute]),
    history: createMemoryHistory({ initialEntries: [initialPath] }),
  })
  await act(async () =>
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )
  return router
}

beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  vi.clearAllMocks()
  mockedHasStoredSsoTokenSafely.mockReturnValue(false)
})

describe("ApplicantHeader", () => {
  it("로그인하지 않아도 기수가 붙은 리크루팅 로고를 보여 준다", async () => {
    mockedGetMeIfSignedIn.mockResolvedValue(null)

    await renderHeader()

    expect(
      screen.getByRole("link", { name: "UMC Recruiting 11th" }),
    ).toHaveAttribute("href", "/recruiting")
  })

  it("비로그인 상태(null)에서는 비활성 문의사항 버튼과 로그인 버튼을 보여 준다", async () => {
    mockedGetMeIfSignedIn.mockResolvedValue(null)

    await renderHeader()

    await waitFor(() => {
      expect(mockedGetMeIfSignedIn).toHaveBeenCalledTimes(1)
    })
    expect(screen.getByRole("button", { name: "문의사항" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "로그인" })).toBeInTheDocument()
  })

  it("저장된 토큰이 있고 응답이 오기 전에는 로그인 버튼을 숨기다가 응답이 오면 프로필을 보여 준다", async () => {
    let resolveMe: ((value: MyInfo | null) => void) | undefined
    mockedHasStoredSsoTokenSafely.mockReturnValue(true)
    mockedGetMeIfSignedIn.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMe = resolve
        }),
    )

    await renderHeader()

    expect(screen.getByRole("button", { name: "문의사항" })).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: "로그인" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /프로필/ }),
    ).not.toBeInTheDocument()

    await act(async () => {
      resolveMe?.(SAMPLE_ME)
    })

    expect(
      await screen.findByRole("button", { name: /프로필/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "로그인" }),
    ).not.toBeInTheDocument()
  })

  it("저장된 토큰이 있어도 응답이 null이면 로그인 버튼을 보여 준다", async () => {
    let resolveMe: ((value: MyInfo | null) => void) | undefined
    mockedHasStoredSsoTokenSafely.mockReturnValue(true)
    mockedGetMeIfSignedIn.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveMe = resolve
        }),
    )

    await renderHeader()

    expect(
      screen.queryByRole("button", { name: "로그인" }),
    ).not.toBeInTheDocument()

    await act(async () => {
      resolveMe?.(null)
    })

    expect(
      await screen.findByRole("button", { name: "로그인" }),
    ).toBeInTheDocument()
  })

  it("로그인 버튼을 누르면 현재 경로와 쿼리를 redirect로 담아 /login으로 이동한다", async () => {
    mockedGetMeIfSignedIn.mockResolvedValue(null)
    const router = await renderHeader("/recruiting/notices/open?tab=detail")

    fireEvent.click(screen.getByRole("button", { name: "로그인" }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
    expect(router.state.location.search).toEqual({
      redirect: "/recruiting/notices/open?tab=detail",
    })
  })

  it("로그인 상태이고 내 정보 조회가 성공하면 프로필 메뉴를 보여 주고 로그아웃 시 현재 경로로 돌아오게 한다", async () => {
    const logout = vi.fn().mockResolvedValue(undefined)
    mockedHasStoredSsoTokenSafely.mockReturnValue(true)
    mockedGetMeIfSignedIn.mockResolvedValue(SAMPLE_ME)
    mockedGetSsoClient.mockReturnValue({
      logout,
    } as unknown as ReturnType<typeof getSsoClient>)

    await renderHeader("/recruiting/notices/open?tab=detail")

    expect(screen.getByRole("button", { name: "문의사항" })).toBeDisabled()
    const profileTrigger = await screen.findByRole("button", {
      name: /프로필/,
    })
    expect(
      screen.queryByRole("button", { name: "로그인" }),
    ).not.toBeInTheDocument()

    fireEvent.click(profileTrigger)
    expect(await screen.findByText("길동")).toBeInTheDocument()
    expect(screen.getByText("홍길동")).toBeInTheDocument()
    expect(screen.getByText("한양대학교 ERICA")).toBeInTheDocument()
    expect(screen.getByRole("menuitemradio", { name: "11기" })).toHaveAttribute(
      "aria-disabled",
      "true",
    )

    fireEvent.click(screen.getByRole("menuitem", { name: "로그아웃" }))
    expect(logout).toHaveBeenCalledWith({
      global: true,
      returnTo: `${window.location.origin}/recruiting/notices/open?tab=detail`,
    })
  })

  it("내 정보 조회에 실패하면 비로그인 액션을 보여 준다", async () => {
    mockedHasStoredSsoTokenSafely.mockReturnValue(true)
    mockedGetMeIfSignedIn.mockRejectedValue(new Error("server error"))

    await renderHeader()

    await waitFor(() => {
      expect(mockedGetMeIfSignedIn).toHaveBeenCalledTimes(1)
    })
    expect(screen.getByRole("button", { name: "문의사항" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "로그인" })).toBeInTheDocument()
  })
})
