import { SSO_STAGES, UnregisteredOriginError } from "@umc-product/auth-client"
import { describe, expect, it } from "vitest"

import { resolveSsoEnv } from "./sso-client"

describe("resolveSsoEnv", () => {
  it("로컬은 local 클라이언트와 /api 프록시를 쓰고, 기본 로그인 방식은 direct다", () => {
    const config = resolveSsoEnv("http://localhost:5173")

    expect(config.clientId).toBe("local")
    expect(config.apiBaseUrl).toBe(SSO_STAGES.local.apiBaseUrl)
    expect(config.loginMode).toBe("direct")
  })

  it("로그인 방식 값이 빈 문자열이면 기본값 direct를 쓴다", () => {
    const config = resolveSsoEnv("http://localhost:5173", { loginMode: " " })

    expect(config.loginMode).toBe("direct")
  })

  it("로컬에서는 env로 인증 앱 방식과 인증 앱 주소를 고를 수 있다", () => {
    const config = resolveSsoEnv("http://localhost:5173", {
      authAppUrl: "http://localhost:5175",
      loginMode: "auth-app",
    })

    expect(config.loginMode).toBe("auth-app")
    expect(config.authAppUrl).toBe("http://localhost:5175")
  })

  it.each([
    ["https://dev.university.neordinary.com", SSO_STAGES.dev],
    ["https://university.neordinary.com", SSO_STAGES.prod],
  ])("%s는 website 클라이언트와 stage 주소를 쓴다", (origin, stage) => {
    const config = resolveSsoEnv(origin)

    expect(config.clientId).toBe("website")
    expect(config.apiBaseUrl).toBe(stage.apiBaseUrl)
    expect(config.authAppUrl).toBe(stage.authAppUrl)
  })

  it("배포 환경에서는 env의 로그인 방식을 무시하고 auth-app을 쓴다", () => {
    const config = resolveSsoEnv("https://university.neordinary.com", {
      loginMode: "direct",
    })

    expect(config.loginMode).toBe("auth-app")
  })

  it.each([
    "http://localhost:4173",
    "https://www.university.neordinary.com",
    "https://dev.admin.university.neordinary.com",
  ])("등록되지 않은 origin %s에서는 오류가 난다", (origin) => {
    expect(() => resolveSsoEnv(origin)).toThrow(UnregisteredOriginError)
  })
})
