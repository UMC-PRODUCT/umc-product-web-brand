import { ApiError } from "@umc-product/auth-client"
import {
  type AxiosAdapter,
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { createApiClient, resolveApiBaseURL } from "./client"

interface Reply {
  status: number
  data?: unknown
}

// 요청을 기록하고 정해 둔 응답을 차례로 돌려주는 가짜 어댑터
function setup(replies: Reply[], apiBaseUrl = "https://api.example.com") {
  const requests: InternalAxiosRequestConfig[] = []
  let accessToken: string | null = "old-token"
  const auth = {
    config: { apiBaseUrl } as never,
    getAccessToken: vi.fn(() => accessToken),
    recoverFromUnauthorized: vi.fn(async () => {
      accessToken = "new-token"
      return accessToken
    }),
    renewAccessToken: vi.fn(async () => {
      accessToken = "new-token"
      return accessToken
    }),
  }
  const adapter: AxiosAdapter = async (config) => {
    requests.push({ ...config, headers: new AxiosHeaders(config.headers) })
    const reply = replies.shift() ?? { status: 200, data: {} }
    const response: AxiosResponse = {
      config,
      data: reply.data,
      headers: {},
      status: reply.status,
      statusText: "",
    }
    if (reply.status >= 400) {
      throw new AxiosError(
        "Request failed",
        AxiosError.ERR_BAD_REQUEST,
        config,
        {},
        response,
      )
    }
    return response
  }
  const api = createApiClient(() => auth)
  api.defaults.adapter = adapter
  return { api, auth, requests }
}

const ok = (result: unknown): Reply => ({
  status: 200,
  data: { success: true, code: "COMMON-200", message: "OK", result },
})

describe("resolveApiBaseURL", () => {
  it.each([
    ["", "/api/v2"],
    ["/api", "/api/v2"],
    ["https://api.example.com", "https://api.example.com/api/v2"],
    ["https://api.example.com/", "https://api.example.com/api/v2"],
    ["https://api.example.com/api/", "https://api.example.com/api/v2"],
    ["https://api.example.com/api/v1", "https://api.example.com/api/v2"],
  ])("%j → %s", (input, expected) => {
    expect(resolveApiBaseURL(input)).toBe(expected)
  })
})

describe("api 클라이언트", () => {
  let ctx: ReturnType<typeof setup>

  beforeEach(() => {
    ctx = setup([ok({ id: "1" })])
  })

  it("baseURL과 Bearer 헤더를 붙인다", async () => {
    const { data } = await ctx.api.get("/member/me")

    expect(data.result).toEqual({ id: "1" })
    expect(ctx.requests[0]?.baseURL).toBe("https://api.example.com/api/v2")
    expect(ctx.requests[0]?.headers.get("Authorization")).toBe(
      "Bearer old-token",
    )
  })

  it("skipAuth 요청은 Authorization 헤더를 뺀다", async () => {
    await ctx.api.get("/schools", { skipAuth: true })

    expect(ctx.requests[0]?.headers.has("Authorization")).toBe(false)
  })

  it("토큰이 없으면 헤더 없이 보낸다", async () => {
    ctx.auth.getAccessToken.mockReturnValue(null)
    await ctx.api.get("/member/me")

    expect(ctx.requests[0]?.headers.has("Authorization")).toBe(false)
  })

  it("HTTP 200이어도 success가 false면 오류로 바꾼다", async () => {
    ctx = setup([
      {
        status: 200,
        data: {
          success: false,
          code: "RECRUITING-0323",
          message: "마감됐어요",
        },
      },
    ])

    const error = await ctx.api.get("/recruiting").catch((e: unknown) => e)

    expect(error).toBeInstanceOf(AxiosError)
    expect((error as AxiosError).message).toBe("마감됐어요")
    expect((error as AxiosError).response?.data).toMatchObject({
      code: "RECRUITING-0323",
    })
  })

  it("401이면 토큰을 갱신하고 한 번 다시 보낸다", async () => {
    ctx = setup([{ status: 401 }, ok("me")])

    const { data } = await ctx.api.get("/member/me")

    expect(data.result).toBe("me")
    expect(ctx.auth.recoverFromUnauthorized).toHaveBeenCalledTimes(1)
    expect(ctx.requests).toHaveLength(2)
    expect(ctx.requests[1]?.headers.get("Authorization")).toBe(
      "Bearer new-token",
    )
  })

  it("다시 보낸 요청도 401이면 더 시도하지 않는다", async () => {
    ctx = setup([{ status: 401 }, { status: 401 }])

    await expect(ctx.api.get("/member/me")).rejects.toBeInstanceOf(AxiosError)
    expect(ctx.auth.recoverFromUnauthorized).toHaveBeenCalledTimes(1)
    expect(ctx.requests).toHaveLength(2)
  })

  it.each([
    [
      "절대 주소로 부른 인증 API",
      "https://api.example.com/api/v1/auth/token/renew",
      {},
    ],
    ["skipAuth 요청", "/schools", { skipAuth: true }],
  ])("%s의 401은 갱신하지 않는다", async (_, url, config) => {
    ctx = setup([{ status: 401 }])

    await expect(ctx.api.get(url, config)).rejects.toBeInstanceOf(AxiosError)
    expect(ctx.auth.recoverFromUnauthorized).not.toHaveBeenCalled()
  })

  it("갱신에 실패하면 패키지 오류를 그대로 던진다", async () => {
    ctx = setup([{ status: 401 }])
    ctx.auth.recoverFromUnauthorized.mockRejectedValue(
      new ApiError("인증이 만료되었습니다.", 401),
    )

    await expect(ctx.api.get("/member/me")).rejects.toBeInstanceOf(ApiError)
    expect(ctx.requests).toHaveLength(1)
  })

  it("optionalAuth 요청에서 갱신에 성공하면 한 번 다시 보낸다", async () => {
    ctx = setup([{ status: 401 }, ok("me")])

    const { data } = await ctx.api.get("/member/me", { optionalAuth: true })

    expect(data.result).toBe("me")
    expect(ctx.auth.renewAccessToken).toHaveBeenCalledTimes(1)
    expect(ctx.auth.recoverFromUnauthorized).not.toHaveBeenCalled()
    expect(ctx.requests).toHaveLength(2)
    expect(ctx.requests[1]?.headers.get("Authorization")).toBe(
      "Bearer new-token",
    )
  })

  it("optionalAuth 요청에서 갱신에 실패하면 로그인으로 보내지 않고 그대로 실패한다", async () => {
    ctx = setup([{ status: 401 }])
    ctx.auth.renewAccessToken.mockRejectedValue(
      new ApiError("refresh token이 없습니다.", 401),
    )

    await expect(
      ctx.api.get("/member/me", { optionalAuth: true }),
    ).rejects.toBeInstanceOf(ApiError)
    expect(ctx.auth.renewAccessToken).toHaveBeenCalledTimes(1)
    expect(ctx.auth.recoverFromUnauthorized).not.toHaveBeenCalled()
    expect(ctx.requests).toHaveLength(1)
  })

  it("403은 갱신하지 않고 그대로 실패한다", async () => {
    ctx = setup([{ status: 403, data: { code: "COMMON-403" } }])

    await expect(ctx.api.get("/recruiting")).rejects.toBeInstanceOf(AxiosError)
    expect(ctx.auth.recoverFromUnauthorized).not.toHaveBeenCalled()
  })

  it("로컬은 프록시를 거치는 /api/v2로 보낸다", async () => {
    ctx = setup([ok(null)], "")
    await ctx.api.get("/member/me")

    expect(ctx.requests[0]?.baseURL).toBe("/api/v2")
  })
})
