import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "./client"
import { curriculumApi } from "./curriculum.api"

vi.mock("./client", () => ({
  api: { get: vi.fn(), put: vi.fn(), post: vi.fn() },
}))

const PART_PATH = "/recruiting/admin/gisus/6/activity-parts/31/curriculums"

describe("curriculumApi", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "false")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("활동 파트 커리큘럼을 역할 id 쿼리와 함께 조회한다", async () => {
    const result = { partId: "31", curriculums: [] }
    vi.mocked(api.get).mockResolvedValue({ data: { result } })

    await expect(
      curriculumApi.getPartCurriculum("6", "157", "31"),
    ).resolves.toBe(result)
    expect(api.get).toHaveBeenCalledWith(PART_PATH, {
      params: { challengerRoleId: "157" },
    })
  })

  it("역할 id가 없으면 쿼리 없이 조회한다", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { result: {} } })

    await curriculumApi.getPartCurriculum("6", null, "31")

    expect(api.get).toHaveBeenCalledWith(PART_PATH, {})
  })

  it("커리큘럼 전체를 revision과 함께 PUT으로 저장한다", async () => {
    const request = { revision: "0", curriculums: [] }
    const result = { revision: "r1" }
    vi.mocked(api.put).mockResolvedValue({ data: { result } })

    await expect(
      curriculumApi.replacePartCurriculum("6", "157", "31", request),
    ).resolves.toBe(result)
    expect(api.put).toHaveBeenCalledWith(PART_PATH, request, {
      params: { challengerRoleId: "157" },
    })
  })

  it("저장한 revision으로 게시를 요청한다", async () => {
    const result = { revision: "r1", effectiveAt: "2026-12-15T15:00:00Z" }
    vi.mocked(api.post).mockResolvedValue({ data: { result } })

    await expect(
      curriculumApi.publishPartCurriculum("6", null, "31", { revision: "r1" }),
    ).resolves.toBe(result)
    expect(api.post).toHaveBeenCalledWith(
      `${PART_PATH}/publish`,
      { revision: "r1" },
      {},
    )
  })
})
