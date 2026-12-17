import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "./client"
import { generationApi } from "./generation.api"
import {
  type GenerationInput,
  type RecruitingGisuV2Response,
} from "./generation.types"

vi.mock("./client", () => ({
  api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

const sampleResponses: RecruitingGisuV2Response[] = [
  {
    gisuId: "10",
    generation: "10",
    startAt: "2025-08-31T15:00:00Z",
    endAt: "2026-02-28T14:59:59.999999Z",
    active: false,
  },
  {
    gisuId: "11",
    generation: "11",
    startAt: "2026-02-28T15:00:00Z",
    endAt: "2026-08-31T14:59:59.999999Z",
    active: true,
  },
]

const createInput: GenerationInput = {
  generation: "12",
  startDate: "2026-09-01",
  startTime: "00:00",
  endDate: "2027-02-28",
  endTime: "23:59",
}

describe("generationApi", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "false")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("기수 목록을 역할 id 쿼리와 함께 조회하고 기수 번호 내림차순으로 변환한다", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { result: sampleResponses } })

    const list = await generationApi.list("157")

    expect(api.get).toHaveBeenCalledWith("/recruiting/admin/gisus", {
      params: { challengerRoleId: "157" },
    })
    expect(list).toEqual([
      {
        id: "11",
        generation: "11",
        startDate: "2026-03-01",
        startTime: "00:00",
        endDate: "2026-08-31",
        endTime: "23:59",
        active: true,
      },
      {
        id: "10",
        generation: "10",
        startDate: "2025-09-01",
        startTime: "00:00",
        endDate: "2026-02-28",
        endTime: "23:59",
        active: false,
      },
    ])
  })

  it("역할 id가 없으면 목록을 쿼리 없이 조회한다", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { result: [] } })

    await generationApi.list(null)

    expect(api.get).toHaveBeenCalledWith("/recruiting/admin/gisus", {})
  })

  it("기수 생성 시 숫자 generation과 ISO 시각 본문·역할 id 쿼리로 요청하고 응답을 변환한다", async () => {
    vi.mocked(api.post).mockResolvedValue({
      data: {
        result: {
          gisuId: "12",
          generation: "12",
          startAt: "2026-08-31T15:00:00Z",
          endAt: "2027-02-28T14:59:59.999Z",
          active: false,
        },
      },
    })

    const created = await generationApi.create("157", createInput)

    expect(api.post).toHaveBeenCalledWith(
      "/recruiting/admin/gisus",
      {
        generation: 12,
        startAt: "2026-08-31T15:00:00Z",
        endAt: "2027-02-28T14:59:59.999Z",
      },
      { params: { challengerRoleId: "157" } },
    )
    expect(created).toEqual({
      id: "12",
      ...createInput,
      active: false,
    })
  })

  it("활동 파트를 생성 본문에 담고, parts가 붙은 응답은 기수 값만 돌려준다", async () => {
    vi.mocked(api.post).mockResolvedValue({
      data: {
        result: {
          gisuId: "12",
          generation: "12",
          startAt: "2026-08-31T15:00:00Z",
          endAt: "2027-02-28T14:59:59.999Z",
          active: false,
          parts: [{ partId: "1", name: "PM" }],
        },
      },
    })

    const created = await generationApi.create("157", {
      ...createInput,
      parts: ["PM"],
    })

    expect(api.post).toHaveBeenCalledWith(
      "/recruiting/admin/gisus",
      expect.objectContaining({ parts: [{ name: "PM" }] }),
      { params: { challengerRoleId: "157" } },
    )
    expect(created).toEqual({ id: "12", ...createInput, active: false })
  })

  it("역할 id가 없으면 기수 생성도 쿼리 없이 요청한다", async () => {
    vi.mocked(api.post).mockResolvedValue({
      data: {
        result: {
          gisuId: "12",
          generation: "12",
          startAt: "2026-08-31T15:00:00Z",
          endAt: "2027-02-28T14:59:59.999Z",
          active: false,
        },
      },
    })

    await generationApi.create(null, createInput)

    expect(api.post).toHaveBeenCalledWith(
      "/recruiting/admin/gisus",
      {
        generation: 12,
        startAt: "2026-08-31T15:00:00Z",
        endAt: "2027-02-28T14:59:59.999Z",
      },
      {},
    )
  })

  it("기수 상세를 역할 id 쿼리와 함께 조회하고 수정·삭제 가능 여부를 함께 변환한다", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        result: {
          gisuId: "11",
          generation: "11",
          startAt: "2026-02-28T15:00:00Z",
          endAt: "2026-08-31T14:59:59.999999Z",
          active: true,
          canEdit: false,
          canEditParts: true,
          canDelete: true,
          parts: [{ partId: "7", name: "PM" }],
        },
      },
    })

    const detail = await generationApi.detail("11", "157")

    expect(api.get).toHaveBeenCalledWith("/recruiting/admin/gisus/11", {
      params: { challengerRoleId: "157" },
    })
    expect(detail).toEqual({
      id: "11",
      generation: "11",
      startDate: "2026-03-01",
      startTime: "00:00",
      endDate: "2026-08-31",
      endTime: "23:59",
      active: true,
      canEdit: false,
      canEditParts: true,
      canDelete: true,
      parts: [{ partId: "7", name: "PM" }],
    })
  })

  it("역할 id가 없으면 기수 상세를 쿼리 없이 조회한다", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        result: {
          gisuId: "11",
          generation: "11",
          startAt: "2026-02-28T15:00:00Z",
          endAt: "2026-08-31T14:59:59.999999Z",
          active: false,
          canEdit: true,
          canEditParts: true,
          canDelete: true,
          parts: [],
        },
      },
    })

    await generationApi.detail("11", null)

    expect(api.get).toHaveBeenCalledWith("/recruiting/admin/gisus/11", {})
  })

  it("기수 수정 시 숫자 generation과 ISO 시각 본문·역할 id 쿼리로 PATCH하고 응답을 변환한다", async () => {
    vi.mocked(api.patch).mockResolvedValue({
      data: {
        result: {
          gisuId: "12",
          generation: "12",
          startAt: "2026-08-31T15:00:00Z",
          endAt: "2027-02-28T14:59:59.999Z",
          active: false,
        },
      },
    })

    const updated = await generationApi.update("12", "157", {
      info: createInput,
    })

    expect(api.patch).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/12",
      {
        generation: 12,
        startAt: "2026-08-31T15:00:00Z",
        endAt: "2027-02-28T14:59:59.999Z",
      },
      { params: { challengerRoleId: "157" } },
    )
    expect(updated).toEqual({ id: "12", ...createInput, active: false })
  })

  it("역할 id가 없으면 기수 수정도 쿼리 없이 요청한다", async () => {
    vi.mocked(api.patch).mockResolvedValue({
      data: {
        result: {
          gisuId: "12",
          generation: "12",
          startAt: "2026-08-31T15:00:00Z",
          endAt: "2027-02-28T14:59:59.999Z",
          active: false,
        },
      },
    })

    await generationApi.update("12", null, { info: createInput })

    expect(api.patch).toHaveBeenCalledWith(
      "/recruiting/admin/gisus/12",
      expect.objectContaining({ generation: 12 }),
      {},
    )
  })

  it.each([
    [
      "파트만",
      { parts: [{ partId: "7", name: "Server" }] },
      { parts: [{ partId: 7, name: "Server" }] },
    ],
    [
      "기수 정보와 파트를 함께",
      { info: createInput, parts: [{ partId: "7", name: "Server" }] },
      {
        generation: 12,
        startAt: "2026-08-31T15:00:00Z",
        endAt: "2027-02-28T14:59:59.999Z",
        parts: [{ partId: 7, name: "Server" }],
      },
    ],
  ])("%s 수정하면 담은 값만 PATCH한다", async (_label, input, body) => {
    vi.mocked(api.patch).mockResolvedValue({
      data: {
        result: {
          gisuId: "12",
          generation: "12",
          startAt: "2026-08-31T15:00:00Z",
          endAt: "2027-02-28T14:59:59.999Z",
          active: true,
        },
      },
    })

    await generationApi.update("12", "157", input)

    expect(vi.mocked(api.patch).mock.calls[0]?.[1]).toStrictEqual(body)
  })

  it("기수 삭제는 역할 id 쿼리가 있으면 붙이고 없으면 빼서 DELETE한다", async () => {
    vi.mocked(api.delete).mockResolvedValue({ status: 204, data: "" })

    await generationApi.remove("12", "157")
    await generationApi.remove("12", null)

    expect(api.delete).toHaveBeenNthCalledWith(
      1,
      "/recruiting/admin/gisus/12",
      { params: { challengerRoleId: "157" } },
    )
    expect(api.delete).toHaveBeenNthCalledWith(
      2,
      "/recruiting/admin/gisus/12",
      {},
    )
  })
})
