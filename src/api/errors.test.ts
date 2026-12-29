import { ApiError } from "@umc-product/auth-client"
import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios"
import { describe, expect, it } from "vitest"

import {
  getErrorStatus,
  getServerErrorCode,
  getServerErrorMessage,
  isRetryableError,
} from "./errors"

function axiosError(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() }
  const response = {
    config,
    data,
    headers: {},
    status,
    statusText: "",
  } as AxiosResponse
  return new AxiosError("요청 실패", "ERR_BAD_REQUEST", config, {}, response)
}

describe("API 오류 함수", () => {
  it("서버 응답에서 상태, 코드, 메시지를 꺼낸다", () => {
    const error = axiosError(403, {
      success: false,
      code: "COMMON-403",
      message: "권한이 없습니다.",
      result: null,
    })

    expect(getErrorStatus(error)).toBe(403)
    expect(getServerErrorCode(error)).toBe("COMMON-403")
    expect(getServerErrorMessage(error)).toBe("권한이 없습니다.")
  })

  it("본문이 없거나 값이 비어 있으면 undefined를 돌려준다", () => {
    expect(getServerErrorCode(axiosError(500, ""))).toBeUndefined()
    expect(
      getServerErrorMessage(axiosError(400, { message: " " })),
    ).toBeUndefined()
  })

  it("응답을 받지 못한 오류는 상태가 없다", () => {
    const error = new AxiosError("timeout", AxiosError.ECONNABORTED)

    expect(getErrorStatus(error)).toBeUndefined()
    expect(getServerErrorMessage(error)).toBeUndefined()
  })

  it("토큰 갱신 실패로 올라온 패키지 ApiError도 읽는다", () => {
    const error = new ApiError("인증이 만료되었습니다.", 401, "COMMON-401")

    expect(getErrorStatus(error)).toBe(401)
    expect(getServerErrorCode(error)).toBe("COMMON-401")
    expect(getServerErrorMessage(error)).toBe("인증이 만료되었습니다.")
  })

  it("axios 오류가 아니면 모두 undefined다", () => {
    const error = new Error("unknown")

    expect(getErrorStatus(error)).toBeUndefined()
    expect(getServerErrorCode(error)).toBeUndefined()
    expect(getServerErrorMessage(error)).toBeUndefined()
  })

  it.each([
    [401, false],
    [403, false],
    [400, false],
    [404, false],
    [409, false],
    [429, false],
    [500, true],
  ])("상태 %i의 재시도 여부는 %s다", (status, expected) => {
    expect(isRetryableError(axiosError(status, null))).toBe(expected)
  })

  it("네트워크 오류는 재시도한다", () => {
    expect(isRetryableError(new AxiosError("Network Error"))).toBe(true)
  })
})
