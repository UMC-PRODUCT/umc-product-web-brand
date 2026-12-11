import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "./client"
import { curriculumApi } from "./curriculum.api"

vi.mock("./client", () => ({
  api: { get: vi.fn() },
}))

describe("curriculumApi", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "false")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("기수의 커리큘럼 목록을 역할 id 쿼리와 함께 조회한다", async () => {
    const result = [{ curriculumId: "2" }]
    vi.mocked(api.get).mockResolvedValue({ data: { result } })

    await expect(curriculumApi.getCurriculums("6", "157")).resolves.toBe(result)
    expect(api.get).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/6/curriculums",
      { params: { challengerRoleId: "157" } },
    )
  })

  it("커리큘럼 상세를 역할 id 쿼리와 함께 조회한다", async () => {
    const result = { curriculumId: "2", weeks: [] }
    vi.mocked(api.get).mockResolvedValue({ data: { result } })

    await expect(curriculumApi.getCurriculum("6", "157", "2")).resolves.toBe(
      result,
    )
    expect(api.get).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/6/curriculums/2",
      { params: { challengerRoleId: "157" } },
    )
  })

  it("역할 id가 없으면 쿼리 없이 조회한다", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { result: [] } })

    await curriculumApi.getCurriculums("6", null)

    expect(api.get).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/6/curriculums",
      {},
    )
  })
})
