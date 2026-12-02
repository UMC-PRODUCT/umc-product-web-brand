import { describe, expect, it } from "vitest"

import { parseReturnTo } from "./return-to"

describe("parseReturnTo", () => {
  it.each(["/recruiting", "/recruiting/settings/generations/11?tab=all", "/"])(
    "앱 안 경로 %s는 그대로 돌려준다",
    (value) => {
      expect(parseReturnTo(value)).toBe(value)
    },
  )

  it.each([
    ["외부 주소", "https://example.com"],
    ["프로토콜 상대 주소", "//example.com"],
    ["역슬래시 프로토콜 상대 주소", "/\\example.com"],
    ["탭이 든 프로토콜 상대 주소", "/\t/example.com"],
    ["줄바꿈이 든 프로토콜 상대 주소", "/\n/example.com"],
    ["상대 경로", "recruiting"],
    ["빈 문자열", ""],
    ["문자열이 아닌 값", 1],
    ["값 없음", undefined],
  ])("%s는 버린다", (_, value) => {
    expect(parseReturnTo(value)).toBeUndefined()
  })
})
