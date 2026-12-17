import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { type GenerationInput } from "./generation.types"

// mock 목록은 모듈 안에 있으므로 테스트마다 새로 불러온다
async function loadMock() {
  vi.resetModules()
  return import("./generation.mock")
}

const period = {
  startDate: "2027-03-01",
  startTime: "00:00",
  endDate: "2027-08-31",
  endTime: "23:59",
}
const input = (generation: string): GenerationInput => ({
  generation,
  ...period,
})

describe("generation.mock", () => {
  let mock: Awaited<ReturnType<typeof loadMock>>

  beforeEach(async () => {
    mock = await loadMock()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("새 기수에는 기수 번호와 상관없는 id를 준다", () => {
    // 11기를 12기로 바꾼 뒤 11기를 다시 만들어도 id가 겹치지 않는다
    mock.updateMockGeneration("11", { info: input("12") })
    const created = mock.createMockGeneration(input("11"))

    const list = mock.listMockGenerations()
    const ids = list.map((item) => item.id)
    expect(created.id).not.toBe("11")
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("생성할 때 파트 이름이 비었거나 겹치면 거절하고 기수를 만들지 않는다", () => {
    for (const parts of [
      ["PM", "  "],
      ["PM", " PM "],
    ]) {
      expect(() =>
        mock.createMockGeneration({ ...input("12"), parts }),
      ).toThrow(mock.GenerationCreateError)
    }
    expect(
      mock.listMockGenerations().some((item) => item.generation === "12"),
    ).toBe(false)
  })

  it("수정할 때 다른 기수와 번호가 겹치면 거절한다", () => {
    expect(() =>
      mock.updateMockGeneration("11", { info: input("10") }),
    ).toThrow(mock.GenerationUpdateError)
    const list = mock.listMockGenerations()
    expect(list.filter((item) => item.generation === "10")).toHaveLength(1)
  })

  it("번호를 그대로 두고 활동 기간만 바꾸는 수정은 저장한다", () => {
    mock.updateMockGeneration("11", { info: input("11") })

    const list = mock.listMockGenerations()
    expect(list.find((item) => item.id === "11")).toMatchObject(input("11"))
  })

  it("목록에 없는 기수를 수정하면 실패로 돌려준다", () => {
    expect(() =>
      mock.updateMockGeneration("999", { info: input("30") }),
    ).toThrow(mock.GenerationUpdateError)
    const list = mock.listMockGenerations()
    expect(list.some((item) => item.generation === "30")).toBe(false)
  })

  it("수정하면 바뀐 기수를 돌려준다", () => {
    const updated = mock.updateMockGeneration("11", {
      info: input("12"),
    })

    expect(updated).toEqual({ id: "11", ...input("12"), active: false })
  })

  it("기수 상세는 수정·삭제할 수 있는 비활성 기수로 돌려준다", () => {
    expect(mock.getMockGenerationDetail("11")).toEqual({
      id: "11",
      generation: "11",
      startDate: "2026-03-01",
      startTime: "00:00",
      endDate: "2026-08-31",
      endTime: "23:59",
      active: false,
      canEdit: true,
      canEditParts: true,
      canDelete: true,
      parts: ["PM", "Design", "Web", "Android"].map((name) => ({
        partId: expect.any(String),
        name,
      })),
    })
  })

  it("목록에 없는 기수의 상세를 열면 기수 없음 오류를 던진다", () => {
    expect(() => mock.getMockGenerationDetail("999")).toThrow(
      mock.GenerationNotFoundError,
    )
  })

  const partNames = (id: string) =>
    mock.getMockGenerationDetail(id).parts.map((part) => part.name)

  function firstTwoParts(id: string) {
    const [first, second] = mock.getMockGenerationDetail(id).parts
    if (!first || !second) throw new Error("샘플 파트 부족")
    return [first, second] as const
  }

  it("생성한 파트를 공백을 빼고 고유한 partId로 저장한다", () => {
    const created = mock.createMockGeneration({
      ...input("12"),
      parts: [" PM ", "Server"],
    })

    const { parts } = mock.getMockGenerationDetail(created.id)
    expect(parts.map((part) => part.name)).toEqual(["PM", "Server"])
    const allIds = [...parts, ...mock.getMockGenerationDetail("11").parts].map(
      (part) => part.partId,
    )
    expect(new Set(allIds).size).toBe(allIds.length)
  })

  it("파트 이름만 바꾸고 두 파트의 이름을 맞바꿀 수 있다", () => {
    const [pm, design] = firstTwoParts("11")

    const updated = mock.updateMockGeneration("11", {
      parts: [
        { partId: pm.partId, name: "Design" },
        { partId: design.partId, name: " PM " },
      ],
    })

    expect(updated.generation).toBe("11")
    expect(partNames("11")).toEqual(["Design", "PM", "Web", "Android"])
  })

  it("없는 partId, 빈 이름, 중복 이름은 거절하고 기수 정보도 바꾸지 않는다", () => {
    const [pm] = firstTwoParts("11")

    for (const parts of [
      [{ partId: "999", name: "Server" }],
      [{ partId: pm.partId, name: "  " }],
      [{ partId: pm.partId, name: "Web" }],
      [
        { partId: pm.partId, name: "Server" },
        { partId: pm.partId, name: "iOS" },
      ],
    ]) {
      expect(() =>
        mock.updateMockGeneration("11", { info: input("30"), parts }),
      ).toThrow(mock.GenerationUpdateError)
    }
    expect(mock.getMockGenerationDetail("11").generation).toBe("11")
    expect(partNames("11")).toEqual(["PM", "Design", "Web", "Android"])
  })

  it("삭제한 기수는 목록과 상세에서 사라진다", () => {
    mock.removeMockGeneration("11")

    expect(mock.listMockGenerations().some((item) => item.id === "11")).toBe(
      false,
    )
    expect(() => mock.getMockGenerationDetail("11")).toThrow(
      mock.GenerationNotFoundError,
    )
  })
})
