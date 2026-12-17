import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, render, screen } from "@testing-library/react"
import { LinkProvider } from "@umc-product/react"
import { beforeAll, describe, expect, it, vi } from "vitest"

import { memberKeys } from "@/api/member.queries"
import { type MyInfo } from "@/api/member.types"
import { type Viewer } from "@/pages/recruiting/-permission/roles"

import { AdminHeader } from "./AdminHeader"
import { RouterLink } from "./RouterLink"

vi.mock("@/auth/sso-client", () => ({ getSsoClient: vi.fn() }))

const SAMPLE_ME: MyInfo = {
  id: "1",
  name: "홍길동",
  nickname: "길동",
  schoolId: "401",
  schoolName: "한양대학교 ERICA",
  profileImageLink: null,
  isSuperAdmin: true,
  currentGisuMemberInfo: {
    gisuId: "3",
    generation: "12",
    isAdmin: true,
    roleTypes: [],
  },
  challengerRoles: [],
}

const VIEWER: Viewer = { assignments: [{ role: "HQ_LEAD" }] }

async function renderHeader(me: MyInfo) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  queryClient.setQueryData(memberKeys.me(), me)
  const router = createRouter({
    routeTree: createRootRoute({
      component: () => (
        <LinkProvider component={RouterLink}>
          <AdminHeader viewer={VIEWER} />
        </LinkProvider>
      ),
    }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  })
  await act(async () =>
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  )
}

beforeAll(() => {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {})
})

describe("AdminHeader 로고", () => {
  it("내 정보의 현재 기수를 리크루팅 로고에 붙인다", async () => {
    await renderHeader(SAMPLE_ME)

    expect(
      screen.getByRole("link", { name: "UMC Recruiting 12th" }),
    ).toHaveAttribute("href", "/recruiting/manage")
  })

  it("현재 기수가 없으면 기수 없이 리크루팅 로고만 보여 준다", async () => {
    await renderHeader({ ...SAMPLE_ME, currentGisuMemberInfo: null })

    expect(
      screen.getByRole("link", { name: "UMC Recruiting" }),
    ).toBeInTheDocument()
  })
})
