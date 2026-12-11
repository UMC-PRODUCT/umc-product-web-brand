import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { rememberLoginReturnTo } from "@/auth/return-to"
import { getSsoClient } from "@/auth/sso-client"
import { routeTree } from "@/routeTree.gen"

vi.mock("@/auth/sso-client", () => ({
  getSsoClient: vi.fn(),
  hasStoredSsoTokenSafely: vi.fn(() => false),
}))

const mockedGetSsoClient = vi.mocked(getSsoClient)

async function renderCallback() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({
      initialEntries: ["/auth/callback?code=bad"],
    }),
    trailingSlash: "never",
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
  window.sessionStorage.clear()
})

describe("로그인 콜백 실패 후 다시 시도", () => {
  it("저장된 복귀 경로가 있으면 다시 시도할 때 redirect 쿼리로 넘긴다", async () => {
    rememberLoginReturnTo("/recruiting/notices/open")
    mockedGetSsoClient.mockReturnValue({
      config: { loginMode: "direct" },
      handleCallback: vi.fn().mockRejectedValue(new Error("invalid code")),
      hasSsoSession: vi.fn().mockResolvedValue(false),
      startLogin: vi.fn(),
    } as unknown as ReturnType<typeof getSsoClient>)

    const router = await renderCallback()

    fireEvent.click(await screen.findByRole("button", { name: "다시 시도" }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
    expect(router.state.location.search).toEqual({
      redirect: "/recruiting/notices/open",
    })
  })

  it("저장된 복귀 경로가 없으면 다시 시도할 때 redirect 없이 /login으로 이동한다", async () => {
    mockedGetSsoClient.mockReturnValue({
      config: { loginMode: "direct" },
      handleCallback: vi.fn().mockRejectedValue(new Error("invalid code")),
      hasSsoSession: vi.fn().mockResolvedValue(false),
      startLogin: vi.fn(),
    } as unknown as ReturnType<typeof getSsoClient>)

    const router = await renderCallback()

    fireEvent.click(await screen.findByRole("button", { name: "다시 시도" }))

    await waitFor(() => {
      expect(router.state.location.pathname).toBe("/login")
    })
    expect(router.state.location.search).toEqual({})
  })
})
