import { ApiError } from "@umc-product/auth-client"
import { AxiosError, type AxiosResponse } from "axios"
import { afterEach, describe, expect, it, vi } from "vitest"

import { hasStoredSsoTokenSafely } from "@/auth/sso-client"

import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import { memberApi } from "./member.api"
import { type MyInfo } from "./member.types"

vi.mock("@/auth/sso-client", () => ({
  hasStoredSsoTokenSafely: vi.fn(),
  getSsoClient: vi.fn(),
}))

const mockedHasStoredSsoTokenSafely = vi.mocked(hasStoredSsoTokenSafely)

const SAMPLE_ME: MyInfo = {
  id: "1",
  name: "홍길동",
  nickname: "길동",
  schoolId: "401",
  schoolName: "한양대학교 ERICA",
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: {
    gisuId: "11",
    generation: "11",
    isAdmin: false,
    roleTypes: [],
  },
  challengerRoles: [],
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe("memberApi.getMeIfSignedIn", () => {
  it("저장된 토큰이 없으면 요청하지 않고 null을 돌려준다", async () => {
    mockedHasStoredSsoTokenSafely.mockReturnValue(false)
    const getSpy = vi.spyOn(api, "get")

    await expect(memberApi.getMeIfSignedIn()).resolves.toBeNull()
    expect(getSpy).not.toHaveBeenCalled()
  })

  it("토큰이 있으면 optionalAuth 옵션으로 내 정보를 조회한다", async () => {
    mockedHasStoredSsoTokenSafely.mockReturnValue(true)
    const getSpy = vi.spyOn(api, "get").mockResolvedValue({
      data: {
        success: true,
        code: "COMMON-200",
        message: "OK",
        result: SAMPLE_ME,
      },
    })

    await expect(memberApi.getMeIfSignedIn()).resolves.toEqual(SAMPLE_ME)
    expect(getSpy).toHaveBeenCalledWith(ENDPOINTS.member.me, {
      optionalAuth: true,
    })
  })

  it("401 갱신 실패(ApiError)면 null을 돌려준다", async () => {
    mockedHasStoredSsoTokenSafely.mockReturnValue(true)
    vi.spyOn(api, "get").mockRejectedValue(
      new ApiError("인증이 만료되었습니다.", 401),
    )

    await expect(memberApi.getMeIfSignedIn()).resolves.toBeNull()
  })

  it("500 등 다른 오류는 그대로 던진다", async () => {
    mockedHasStoredSsoTokenSafely.mockReturnValue(true)
    const serverError = new AxiosError(
      "Server Error",
      AxiosError.ERR_BAD_RESPONSE,
      undefined,
      undefined,
      { status: 500 } as AxiosResponse,
    )
    vi.spyOn(api, "get").mockRejectedValue(serverError)

    await expect(memberApi.getMeIfSignedIn()).rejects.toBe(serverError)
  })
})
