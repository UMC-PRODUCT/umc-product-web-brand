import { screen } from "@testing-library/react"
import { LinkProvider, SideNavigation } from "@umc-product/react"
import { describe, expect, it } from "vitest"

import { renderWithRouter } from "@/test/renderWithRouter"

import { RouterLink } from "./RouterLink"

const base = "/recruiting/settings/generations/6"
const items = [
  { label: "기수 관리", href: base },
  { label: "지부 관리", href: `${base}/chapters` },
]

async function renderSideNavigation(path: string) {
  await renderWithRouter(
    <LinkProvider component={RouterLink}>
      <SideNavigation currentPath={path} items={items} />
    </LinkProvider>,
    { path },
  )
}

describe("RouterLink", () => {
  it("하위 경로에 있을 때 상위 경로 메뉴를 현재 메뉴로 표시하지 않는다", async () => {
    await renderSideNavigation(`${base}/chapters`)

    expect(screen.getByRole("link", { name: "지부 관리" })).toHaveAttribute(
      "aria-current",
      "page",
    )
    expect(screen.getByRole("link", { name: "기수 관리" })).not.toHaveAttribute(
      "aria-current",
    )
  })

  it("경로가 정확히 같으면 현재 메뉴로 표시한다", async () => {
    await renderSideNavigation(base)

    expect(screen.getByRole("link", { name: "기수 관리" })).toHaveAttribute(
      "aria-current",
      "page",
    )
    expect(screen.getByRole("link", { name: "지부 관리" })).not.toHaveAttribute(
      "aria-current",
    )
  })
})
