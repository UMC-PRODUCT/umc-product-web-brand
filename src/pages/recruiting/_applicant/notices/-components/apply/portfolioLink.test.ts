import { describe, expect, it } from "vitest"

import { normalizePortfolioLink } from "./portfolioLink"

describe("normalizePortfolioLink", () => {
  it.each([
    ["https://github.com/umc", "https://github.com/umc"],
    ["http://example.com", "http://example.com"],
    ["HTTPS://Example.com/a?b=1#c", "HTTPS://Example.com/a?b=1#c"],
    ["  https://notion.so/page  ", "https://notion.so/page"],
    ["https://example.com:8080/x", "https://example.com:8080/x"],
    ["https://포트폴리오.한국/me", "https://포트폴리오.한국/me"],
    ["https://a.b", "https://a.b"],
    ["https://portfolio.zip", "https://portfolio.zip"],
  ])("scheme이 있는 주소 %j는 그대로 받는다", (input, expected) => {
    expect(normalizePortfolioLink(input)).toBe(expected)
  })

  it.each([
    ["github.com/umc", "https://github.com/umc"],
    ["www.example.co.kr", "https://www.example.co.kr"],
    ["example.com:8080/x", "https://example.com:8080/x"],
    ["  notion.so/page ", "https://notion.so/page"],
  ])("scheme 없는 주소 %j는 https://를 붙인다", (input, expected) => {
    expect(normalizePortfolioLink(input)).toBe(expected)
  })

  it.each([
    "",
    "   ",
    "1234",
    "1.5",
    "i.e",
    "192.168.0.1",
    "resume.pdf",
    "portfolio.zip",
    "내 포트폴리오",
    "포트폴리오",
    "https://exa mple.com",
    "github.com/my page",
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html,hello",
    "ftp://example.com/a",
    "mailto:me@example.com",
    "me@example.com",
    "https://user@example.com",
    "http://",
    "https://localhost",
    "localhost:3000",
    "http:/example.com",
    "https://.com",
    "https://example.",
    "https://example.com:abc",
  ])("%j는 링크로 읽지 않는다", (input) => {
    expect(normalizePortfolioLink(input)).toBeNull()
  })
})
