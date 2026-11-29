import { act, fireEvent, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { renderWithRouter } from "@/test/renderWithRouter"

import { Footer } from "./Footer"

describe("Footer", () => {
  it("기본은 다크 모드의 default 배치이고 헤더 톤을 알린다", async () => {
    await renderWithRouter(<Footer />)

    const footer = screen.getByRole("contentinfo")
    expect(footer).toHaveAttribute("data-header-tone", "dark")
    expect(footer).toHaveAttribute("data-mode", "dark")
    expect(footer).toHaveAttribute("data-variant", "default")
  })

  it("라이트 톤은 라이트 모드로, variant는 그대로 넘긴다", async () => {
    await renderWithRouter(<Footer tone="light" variant="hero" />)

    const footer = screen.getByRole("contentinfo")
    expect(footer).toHaveAttribute("data-header-tone", "light")
    expect(footer).toHaveAttribute("data-mode", "light")
    expect(footer).toHaveAttribute("data-variant", "hero")
  })

  it("공식 홈페이지 주소의 링크는 라우터로 사이트 안에서 이동한다", async () => {
    const { router } = await renderWithRouter(<Footer />, {
      path: "/projects",
    })

    const link = screen.getByRole("link", { name: "UMC PRODUCT" })
    expect(link).toHaveAttribute("href", "/about/umc-product")
    expect(link).not.toHaveAttribute("target")

    await act(async () => {
      fireEvent.click(link)
    })
    expect(router.state.location.pathname).toBe("/about/umc-product")
  })

  it("공식 홈페이지 링크는 랜딩 히어로 위치로 이동한다", async () => {
    await renderWithRouter(<Footer />)

    expect(
      screen.getByRole("link", { name: "UMC 공식 홈페이지" }),
    ).toHaveAttribute("href", "/#hero")
  })

  it("외부 링크는 새 창으로 열고 화면 낭독기에 알린다", async () => {
    await renderWithRouter(<Footer />)

    const link = screen.getByRole("link", { name: "iOS (새 창)" })
    expect(link).toHaveAttribute(
      "href",
      "https://apps.apple.com/kr/app/umc/id6759412446",
    )
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  })

  it("메일 링크는 새 창 없이 연다", async () => {
    await renderWithRouter(<Footer />)

    const link = screen.getByRole("link", { name: "university@neordinary.com" })
    expect(link).toHaveAttribute("href", "mailto:university@neordinary.com")
    expect(link).not.toHaveAttribute("target")
  })
})
