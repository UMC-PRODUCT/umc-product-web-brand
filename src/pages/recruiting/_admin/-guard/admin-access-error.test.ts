import { ApiError, UnregisteredOriginError } from "@umc-product/auth-client"
import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"

import { AdminForbiddenError } from "./admin-access"
import { getAdminAccessErrorKind } from "./admin-access-error"

function axiosError(status: number) {
  const config = { headers: new AxiosHeaders() }
  const response = {
    config,
    data: { success: false, code: "COMMON-401", message: "", result: null },
    headers: {},
    status,
    statusText: "",
  } as AxiosResponse
  return new AxiosError("요청 실패", "ERR_BAD_REQUEST", config, {}, response)
}

describe("getAdminAccessErrorKind", () => {
  it.each([
    ["역할 없음", new AdminForbiddenError(), "forbidden"],
    [
      "등록되지 않은 주소",
      new UnregisteredOriginError("http://localhost:4173"),
      "unregistered-origin",
    ],
    [
      "토큰 갱신 실패(패키지 401)",
      new ApiError("인증이 만료되었습니다.", 401),
      "redirecting-to-login",
    ],
    ["갱신 뒤에도 401(axios)", axiosError(401), "session-rejected"],
    ["서버 오류", axiosError(500), "unknown"],
    ["패키지의 401이 아닌 오류", new ApiError("요청 실패", 500), "unknown"],
    ["알 수 없는 오류", new Error("network"), "unknown"],
  ] as const)("%s → %s", (_, error, expected) => {
    expect(getAdminAccessErrorKind(error)).toBe(expected)
  })
})
