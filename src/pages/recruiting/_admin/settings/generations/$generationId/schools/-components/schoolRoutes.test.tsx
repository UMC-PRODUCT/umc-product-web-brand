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

import { type RoleAssignment } from "@/pages/recruiting/-permission/roles"
import { routeTree } from "@/routeTree.gen"

// 운영진 진입 가드는 SSO와 내 정보 API를 부른다. 테스트에서는 정한 역할로 통과시킨다
const viewerAssignments = vi.hoisted(() => ({
  current: [{ role: "HQ_LEAD" }] as RoleAssignment[],
}))
vi.mock("@/pages/recruiting/_admin/-guard/load-admin-access", () => ({
  loadAdminAccess: async () => ({
    status: "allowed",
    viewer: { assignments: viewerAssignments.current },
  }),
}))
// 헤더는 내 정보 API를 따로 불러서 이 테스트와 상관없는 요청이 나간다
vi.mock("@/components/recruiting/AdminHeader", () => ({
  AdminHeader: () => null,
}))

const SCHOOLS_PATH = "/recruiting/settings/generations/11/schools"

async function renderAt(path: string, assignments: RoleAssignment[]) {
  viewerAssignments.current = assignments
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

// 라우터의 스크롤 복원이 jsdom에 없는 window.scrollTo를 부른다
beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

afterEach(() => {
  viewerAssignments.current = [{ role: "HQ_LEAD" }]
})

describe("학교 등록 화면", () => {
  it("편집 권한이면 등록 폼과 브레드크럼을 보여 준다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}/new`, [{ role: "HQ_LEAD" }])

    expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/new`)
    expect(
      await screen.findByRole("heading", { name: "학교 등록" }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText("공식 이름")).toBeInTheDocument()
    expect(getBreadcrumbLabels().slice(-2)).toEqual(["학교 관리", "학교 등록"])
  })

  it.each<[string, RoleAssignment[]]>([
    ["CHAPTER_ADMIN", [{ role: "CHAPTER_ADMIN", chapterId: "1" }]],
    ["SCHOOL_ADMIN", [{ role: "SCHOOL_ADMIN", schoolId: "101" }]],
  ])(
    "등록 권한이 없는 %s로 URL에 들어오면 학교 목록으로 돌려보낸다",
    async (_, assignments) => {
      const router = await renderAt(`${SCHOOLS_PATH}/new`, assignments)

      expect(router.state.location.pathname).toBe(SCHOOLS_PATH)
      expect(
        await screen.findByRole("heading", { name: "학교 관리" }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole("heading", { name: "학교 등록" }),
      ).not.toBeInTheDocument()
    },
  )
})

describe("학교 상세 화면", () => {
  it.each<[string, RoleAssignment[]]>([
    ["HQ_LEAD", [{ role: "HQ_LEAD" }]],
    ["HQ_ADMIN", [{ role: "HQ_ADMIN" }]],
  ])("%s는 학교 등록 폼과 학교 삭제 버튼을 본다", async (_, assignments) => {
    await renderAt(`${SCHOOLS_PATH}/101`, assignments)

    expect(
      await screen.findByRole("heading", { name: "학교 등록" }),
    ).toBeInTheDocument()
    expect(await screen.findByLabelText("공식 이름")).toHaveValue(
      "숙명여자대학교",
    )
    expect(
      screen.getByRole("button", { name: "학교 삭제" }),
    ).toBeInTheDocument()
    expect(getBreadcrumbLabels().slice(-2)).toEqual(["학교 관리", "학교 등록"])
  })

  it.each<[string, RoleAssignment[]]>([
    [
      "본인 학교 CHAPTER_ADMIN",
      [{ role: "CHAPTER_ADMIN", chapterId: "1", schoolId: "101" }],
    ],
    ["본인 학교 SCHOOL_ADMIN", [{ role: "SCHOOL_ADMIN", schoolId: "101" }]],
  ])(
    "%s는 학교 수정 폼은 볼 수 있지만 학교 삭제 버튼은 보지 못한다",
    async (_, assignments) => {
      await renderAt(`${SCHOOLS_PATH}/101`, assignments)

      expect(
        await screen.findByRole("heading", { name: "학교 등록" }),
      ).toBeInTheDocument()
      expect(await screen.findByLabelText("공식 이름")).toHaveValue(
        "숙명여자대학교",
      )
      expect(
        screen.queryByRole("button", { name: "학교 삭제" }),
      ).not.toBeInTheDocument()
    },
  )

  it("편집 권한이 없는 학교는 학교 정보 읽기 전용으로 보여 준다", async () => {
    await renderAt(`${SCHOOLS_PATH}/101`, [
      { role: "SCHOOL_ADMIN", schoolId: "102" },
    ])

    expect(
      await screen.findByRole("heading", { name: "학교 정보" }),
    ).toBeInTheDocument()
    expect(await screen.findByText("숙명여자대학교")).toBeInTheDocument()
    expect(screen.queryByLabelText("공식 이름")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "학교 삭제" }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()
    expect(getBreadcrumbLabels().slice(-2)).toEqual(["학교 관리", "학교 정보"])
  })

  it("없는 학교 ID로 들어오면 미발견 안내와 목록 이동 버튼을 보여 준다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}/9999`, [{ role: "HQ_LEAD" }])

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "학교를 찾을 수 없어요.",
    )
    fireEvent.click(
      screen.getByRole("button", { name: "학교 목록으로 돌아가기" }),
    )
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(SCHOOLS_PATH)
    })
  })
})

describe("학교 목록 이동 연결", () => {
  it("학교 등록 버튼을 누르면 검색 쿼리 없이 등록 화면으로 이동한다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}?q=숙명`, [
      { role: "HQ_LEAD" },
    ])

    fireEvent.click(await screen.findByRole("button", { name: "학교 등록" }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/new`)
    })
    expect(router.state.location.searchStr).toBe("")
  })

  it("학교 카드를 누르면 검색 쿼리 없이 해당 학교 상세로 이동한다", async () => {
    const router = await renderAt(`${SCHOOLS_PATH}?q=숙명`, [
      { role: "HQ_LEAD" },
    ])

    fireEvent.click(await screen.findByRole("link", { name: /숙명여자대학교/ }))
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${SCHOOLS_PATH}/101`)
    })
    expect(router.state.location.searchStr).toBe("")
  })
})
