import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, render, screen } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { type RecruitingRole } from "@/pages/recruiting/-permission/roles"
import { routeTree } from "@/routeTree.gen"

// 운영진 진입 가드는 SSO와 내 정보 API를 부른다. 테스트에서는 정한 역할로 통과시킨다
const viewerRole = vi.hoisted(() => ({ current: "HQ_LEAD" as string }))
vi.mock("@/pages/recruiting/_admin/-guard/load-admin-access", () => ({
  loadAdminAccess: async () => ({
    status: "allowed",
    viewer: { assignments: [{ role: viewerRole.current }] },
  }),
}))
// 헤더는 내 정보 API를 따로 불러서 이 테스트와 상관없는 요청이 나간다
vi.mock("@/components/recruiting/AdminHeader", () => ({
  AdminHeader: () => null,
}))

const LIST_PATH = "/recruiting/settings/generations"

async function renderAt(path: string, role: RecruitingRole) {
  viewerRole.current = role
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

// 라우터의 스크롤 복원이 jsdom에 없는 window.scrollTo를 부른다
beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  viewerRole.current = "HQ_LEAD"
})

describe("기수 설정 목록", () => {
  it.each(["SUPER_ADMIN", "HQ_LEAD"] as const)(
    "%s에게는 새 기수 버튼을 보여 준다",
    async (role) => {
      await renderAt(LIST_PATH, role)

      expect(
        await screen.findByRole("button", { name: "새 기수" }),
      ).toBeInTheDocument()
    },
  )

  it.each([
    "HQ_ADMIN",
    "CHAPTER_ADMIN",
    "SCHOOL_ADMIN",
    "SCHOOL_STAFF",
  ] as const)("%s에게는 새 기수 버튼을 숨긴다", async (role) => {
    await renderAt(LIST_PATH, role)

    expect(await screen.findByText("UMC 11기")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "새 기수" }),
    ).not.toBeInTheDocument()
  })
})

describe("새 기수 생성 화면", () => {
  it("편집 권한이면 생성 화면을 연다", async () => {
    const router = await renderAt(`${LIST_PATH}/new`, "HQ_LEAD")

    expect(router.state.location.pathname).toBe(`${LIST_PATH}/new`)
    expect(
      await screen.findByRole("heading", { name: "새 기수 생성" }),
    ).toBeInTheDocument()
  })

  it("읽기 권한으로 URL에 들어오면 기수 목록으로 돌려보낸다", async () => {
    const router = await renderAt(`${LIST_PATH}/new`, "HQ_ADMIN")

    expect(router.state.location.pathname).toBe(LIST_PATH)
    expect(
      await screen.findByRole("heading", { name: "기수 설정" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("heading", { name: "새 기수 생성" }),
    ).not.toBeInTheDocument()
  })
})
