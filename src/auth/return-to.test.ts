import { afterEach, describe, expect, it } from "vitest"

import {
  DEFAULT_RETURN_TO,
  parseReturnTo,
  rememberLoginReturnTo,
  takeLoginReturnTo,
} from "./return-to"

afterEach(() => {
  window.sessionStorage.clear()
})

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

describe("DEFAULT_RETURN_TO", () => {
  it("운영진 첫 화면인 모집 관리이고 검사를 통과한다", () => {
    expect(DEFAULT_RETURN_TO).toBe("/recruiting/manage")
    expect(parseReturnTo(DEFAULT_RETURN_TO)).toBe(DEFAULT_RETURN_TO)
  })
})

describe("rememberLoginReturnTo / takeLoginReturnTo", () => {
  it("저장 후 꺼내면 경로를 돌려주고 두 번째 호출에는 undefined다", () => {
    rememberLoginReturnTo("/recruiting/notices/open")

    expect(takeLoginReturnTo()).toBe("/recruiting/notices/open")
    expect(takeLoginReturnTo()).toBeUndefined()
  })

  it.each(["https://evil.example", "//evil"])(
    "안전하지 않은 값 %s를 저장하거나 직접 넣어도 undefined를 돌려준다",
    (unsafe) => {
      rememberLoginReturnTo(unsafe)
      expect(takeLoginReturnTo()).toBeUndefined()

      window.sessionStorage.setItem("umc.brand.loginReturnTo", unsafe)
      expect(takeLoginReturnTo()).toBeUndefined()
    },
  )
})
