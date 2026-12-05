import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router"
import { act, render, screen, within } from "@testing-library/react"
import { LinkProvider } from "@umc-product/react"
import { type ReactNode } from "react"
import { describe, expect, it } from "vitest"

import { AdminSidebarLayout } from "./AdminSidebarLayout"
import {
  getSettingsBreadcrumbPrefix,
  getSettingsNavigation,
} from "./adminNavigation"
import { RecruitingPageHeader } from "./RecruitingPageHeader"
import { RouterLink } from "./RouterLink"

const base = "/recruiting/settings/generations/6"
const items = getSettingsNavigation({ assignments: [{ role: "HQ_LEAD" }] }, "6")

// 설정 레이아웃 아래에 학교 관리 화면 하나를 둔 라우터
async function renderSchoolsPage(header: ReactNode) {
  const rootRoute = createRootRoute({
    component: () => (
      <LinkProvider component={RouterLink}>
        <AdminSidebarLayout
          breadcrumbPrefix={getSettingsBreadcrumbPrefix("6", "11")}
          items={items}
          label="설정 메뉴"
          title="UMC 11th"
        />
      </LinkProvider>
    ),
  })
  const schoolsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: `${base}/schools`,
    component: () => header,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([schoolsRoute]),
    history: createMemoryHistory({ initialEntries: [`${base}/schools`] }),
  })
  await act(async () => render(<RouterProvider router={router} />))
}

function breadcrumbs() {
  const nav = screen.getByRole("navigation", { name: "브레드크럼" })
  return within(nav)
    .getAllByRole("listitem")
    .map((item) => item.textContent)
}

describe("AdminSidebarLayout 브레드크럼", () => {
  it("화면이 제목만 넘겨도 레이아웃의 브레드크럼이 붙는다", async () => {
    await renderSchoolsPage(<RecruitingPageHeader title="학교 관리" />)

    expect(breadcrumbs()).toEqual(["설정", "기수 설정", "11기", "학교 관리"])
    expect(screen.getByRole("link", { name: "기수 설정" })).toHaveAttribute(
      "href",
      "/recruiting/settings/generations",
    )
    expect(screen.getByRole("link", { name: "11기" })).toHaveAttribute(
      "href",
      base,
    )
    // 마지막 칸(현재 화면)은 링크가 아니다
    const nav = screen.getByRole("navigation", { name: "브레드크럼" })
    expect(within(nav).getByText("학교 관리")).toHaveAttribute(
      "aria-current",
      "page",
    )
  })

  it("버튼을 넘겨도 같은 브레드크럼이 붙는다", async () => {
    await renderSchoolsPage(
      <RecruitingPageHeader
        actions={<button type="button">저장하기</button>}
        title="학교 관리"
      />,
    )

    expect(breadcrumbs()).toEqual(["설정", "기수 설정", "11기", "학교 관리"])
    expect(screen.getByRole("button", { name: "저장하기" })).toBeInTheDocument()
  })

  it("더 깊은 화면은 breadcrumbs로 바꿀 수 있다", async () => {
    await renderSchoolsPage(
      <RecruitingPageHeader
        breadcrumbs={[{ label: "설정" }, { label: "편집" }]}
        title="Design 워크북 편집"
      />,
    )

    expect(breadcrumbs()).toEqual(["설정", "편집"])
  })
})
