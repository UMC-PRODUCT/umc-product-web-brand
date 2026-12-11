import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { ToastProvider } from "@umc-product/react"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { generationApi } from "@/api/generation.api"
import { type Generation } from "@/api/generation.types"
import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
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
vi.mock("@/api/member.api", () => ({
  memberApi: { getMe: vi.fn() },
}))
vi.mock("@/api/generation.api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/generation.api")>()
  return {
    ...actual,
    generationApi: {
      ...actual.generationApi,
      list: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  }
})

const LIST_PATH = "/recruiting/settings/generations"

const SAMPLE_GENERATIONS: Generation[] = [
  {
    id: "11",
    generation: "11",
    startDate: "2026-03-01",
    startTime: "00:00",
    endDate: "2026-08-31",
    endTime: "23:59",
  },
]

function makeMyInfo(role: RecruitingRole): MyInfo {
  const isSuperAdmin = role === "SUPER_ADMIN"
  return {
    id: "1",
    name: "테스트",
    nickname: null,
    schoolId: "10",
    schoolName: null,
    profileImageLink: null,
    isSuperAdmin,
    currentGisuMemberInfo: {
      gisuId: "11",
      generation: "11",
      isAdmin: true,
      roleTypes: isSuperAdmin ? [] : ["CENTRAL_PRESIDENT"],
    },
    challengerRoles: isSuperAdmin
      ? []
      : [
          {
            id: "101",
            roleType: "CENTRAL_PRESIDENT",
            organizationType: "CENTRAL",
            organizationId: "11",
            gisuId: "11",
          },
        ],
  }
}

async function renderAt(path: string, role: RecruitingRole) {
  viewerRole.current = role
  vi.mocked(memberApi.getMe).mockResolvedValue(makeMyInfo(role))
  vi.mocked(generationApi.list).mockResolvedValue(SAMPLE_GENERATIONS)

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
  vi.clearAllMocks()
})

describe("기수 설정 목록", () => {
  it.each(["SUPER_ADMIN", "HQ_LEAD"] as const)(
    "%s에게는 새 기수 버튼을 보여 준다",
    async (role) => {
      await renderAt(LIST_PATH, role)

      expect(
        await screen.findByRole("button", { name: "새 기수" }),
      ).toBeInTheDocument()
      expect(generationApi.list).toHaveBeenCalledWith(
        role === "SUPER_ADMIN" ? null : "101",
      )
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

describe("기수 관리 화면", () => {
  it("파트를 추가·입력하고 기수 번호를 바꿔 저장해 목록이 갱신돼도 파트 입력이 남는다", async () => {
    let generations = [...SAMPLE_GENERATIONS]
    vi.mocked(generationApi.update).mockImplementation(async (id, input) => {
      const updated = { id, ...input }
      generations = generations.map((item) => (item.id === id ? updated : item))
    })

    await renderAt(`${LIST_PATH}/11`, "HQ_LEAD")
    // 목록 조회가 끝나 sample → saved 전환이 완료된 뒤부터 편집을 시작한다
    expect(
      await screen.findByText("현재 마지막 기수는 11기예요."),
    ).toBeInTheDocument()
    vi.mocked(generationApi.list).mockImplementation(async () => [
      ...generations,
    ])

    fireEvent.click(screen.getByRole("button", { name: "추가하기" }))
    fireEvent.change(screen.getByRole("textbox", { name: "파트 01 이름" }), {
      target: { value: "PM" },
    })
    fireEvent.change(screen.getByRole("textbox", { name: "기수" }), {
      target: { value: "12" },
    })

    fireEvent.click(screen.getByRole("button", { name: "저장" }))
    fireEvent.click(await screen.findByRole("button", { name: "저장하기" }))

    await waitFor(() =>
      expect(generationApi.update).toHaveBeenCalledWith("11", {
        ...SAMPLE_GENERATIONS[0],
        generation: "12",
      }),
    )
    // 목록이 다시 조회되어 제목의 기수 번호가 바뀌어도 폼이 다시 마운트되지 않아 파트가 유지된다
    expect(
      await screen.findByRole("heading", { name: "12기" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("textbox", { name: "파트 01 이름" })).toHaveValue(
      "PM",
    )
    expect(screen.getByRole("button", { name: "저장" })).toBeDisabled()
  })
})
