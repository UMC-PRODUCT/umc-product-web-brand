import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "./client"
import { quotaApi } from "./quota.api"
import { type RecruitingQuotaSaveV2Request } from "./quota.types"

vi.mock("./client", () => ({
  api: { get: vi.fn(), patch: vi.fn(), post: vi.fn() },
}))

describe("quotaApi.saveQuotas", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "false")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("기수의 TO 경로로 요청 본문을 그대로 PATCH한다", async () => {
    const request: RecruitingQuotaSaveV2Request = {
      revision: "2026-12-09T07:00:00Z",
      schools: [{ schoolId: 101, plan: 1, design: 2, webPe: 3, mobilePe: 4 }],
    }

    await quotaApi.saveQuotas("7", request)

    expect(api.patch).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/7/quotas",
      request,
    )
  })
})

describe("quotaApi.previewQuotas", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "false")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("기수의 자동 배정안 경로로 지부 id를 POST하고 결과를 돌려준다", async () => {
    const result = { chapters: [] }
    vi.mocked(api.post).mockResolvedValue({ data: { result } })

    await expect(quotaApi.previewQuotas("7", { chapterId: 42 })).resolves.toBe(
      result,
    )
    expect(api.post).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/7/quota-previews",
      { chapterId: 42 },
    )
  })
})
