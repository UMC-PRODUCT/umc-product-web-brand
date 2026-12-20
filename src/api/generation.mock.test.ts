import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  type GenerationCreateInput,
  type GenerationInput,
  type RecruitingPeriodInput,
} from "./generation.types"

// mock 목록은 모듈 안에 있으므로 테스트마다 새로 불러온다
async function loadMock() {
  vi.resetModules()
  return import("./generation.mock")
}

// 권한은 지금 시각으로 계산한다. 11기(2026-03-01~08-31)가 운영 중이고, 11기 종료 50일 전(07-12)이 지난 때로 맞춘다
const NOW = "2026-07-20T12:00:00+09:00"

const period = {
  startDate: "2027-03-01",
  startTime: "00:00",
  endDate: "2027-08-31",
  endTime: "23:59",
}
const recruiting: RecruitingPeriodInput = {
  recruitingStartDate: "2027-02-08",
  recruitingStartTime: "09:00",
  recruitingEndDate: "2027-02-22",
  recruitingEndTime: "23:59",
}
const input = (generation: string): GenerationInput => ({
  generation,
  ...period,
})
const createInput = (
  generation: string,
  overrides: Partial<GenerationCreateInput> = {},
): GenerationCreateInput => ({
  ...input(generation),
  ...recruiting,
  ...overrides,
})
const noPartChanges = { renamed: [], added: [], deletedIds: [] }

describe("generation.mock", () => {
  let mock: Awaited<ReturnType<typeof loadMock>>

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(NOW))
    mock = await loadMock()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it("새 기수에는 기수 번호와 상관없는 id를 준다", () => {
    // 11기를 12기로 바꾼 뒤 11기를 다시 만들어도 id가 겹치지 않는다.
    // 번호가 가장 큰 기수의 종료일로 생성 가능 시점을 정하므로 11기의 원래 기간을 그대로 둔다
    mock.updateMockGeneration("11", {
      info: { ...input("12"), startDate: "2026-03-01", endDate: "2026-08-31" },
    })
    const created = mock.createMockGeneration(createInput("11"))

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
        mock.createMockGeneration(createInput("12", { parts })),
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

  it("공식 리크루팅 기간이 없는 운영 중인 기수는 정보와 파트 이름을 고칠 수 있지만 파트는 지울 수 없다", () => {
    expect(mock.getMockGenerationDetail("11")).toEqual({
      id: "11",
      generation: "11",
      startDate: "2026-03-01",
      startTime: "00:00",
      endDate: "2026-08-31",
      endTime: "23:59",
      active: false,
      recruitingStartDate: "",
      recruitingStartTime: "",
      recruitingEndDate: "",
      recruitingEndTime: "",
      canEdit: true,
      canEditRecruitingStart: true,
      canEditParts: true,
      canDeleteParts: false,
      canDelete: true,
      parts: ["PM", "Design", "Web", "Android"].map((name) => ({
        partId: expect.any(String),
        name,
      })),
    })
  })

  it("활동이 끝난 기수는 모든 권한이 없다", () => {
    expect(mock.getMockGenerationDetail("10")).toMatchObject({
      canEdit: false,
      canEditRecruitingStart: false,
      canEditParts: false,
      canDeleteParts: false,
      canDelete: false,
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
    const created = mock.createMockGeneration(
      createInput("12", { parts: [" PM ", "Server"] }),
    )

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
      parts: {
        ...noPartChanges,
        renamed: [
          { partId: pm.partId, name: "Design" },
          { partId: design.partId, name: " PM " },
        ],
      },
    })

    expect(updated.generation).toBe("11")
    expect(partNames("11")).toEqual(["Design", "PM", "Web", "Android"])
  })

  it("없는 partId, 빈 이름, 중복 이름은 거절하고 기수 정보도 바꾸지 않는다", () => {
    const [pm] = firstTwoParts("11")

    for (const parts of [
      { ...noPartChanges, renamed: [{ partId: "999", name: "Server" }] },
      { ...noPartChanges, renamed: [{ partId: pm.partId, name: "  " }] },
      { ...noPartChanges, renamed: [{ partId: pm.partId, name: "Web" }] },
      {
        ...noPartChanges,
        renamed: [
          { partId: pm.partId, name: "Server" },
          { partId: pm.partId, name: "iOS" },
        ],
      },
      { ...noPartChanges, added: ["PM"] },
      { ...noPartChanges, added: ["iOS", " iOS "] },
      { ...noPartChanges, added: ["  "] },
    ]) {
      expect(() =>
        mock.updateMockGeneration("11", { info: input("30"), parts }),
      ).toThrow(mock.GenerationUpdateError)
    }
    expect(mock.getMockGenerationDetail("11").generation).toBe("11")
    expect(partNames("11")).toEqual(["PM", "Design", "Web", "Android"])
  })

  describe("공식 리크루팅 기간", () => {
    const created = (overrides: Partial<GenerationCreateInput> = {}) =>
      mock.createMockGeneration(createInput("12", overrides))

    it("생성할 때 받은 기간을 상세에 돌려준다", () => {
      const { id } = created()

      expect(mock.getMockGenerationDetail(id)).toMatchObject(recruiting)
      // 목록 응답에는 공식 리크루팅 기간이 없다
      expect(mock.listMockGenerations()[0]).not.toHaveProperty(
        "recruitingStartDate",
      )
    })

    // 한국 날짜로 시작일과 종료일을 포함해 25일까지 된다. 활동은 3월 말에 시작한다
    it.each([
      ["포함 25일", "2027-02-04", "2027-02-28", true],
      ["포함 26일", "2027-02-03", "2027-02-28", false],
      ["연말을 넘는 포함 25일", "2026-12-20", "2027-01-13", true],
      ["연말을 넘는 포함 26일", "2026-12-20", "2027-01-14", false],
    ])("%s (%s ~ %s)이면 %s", (_label, startDate, endDate, ok) => {
      const attempt = () =>
        created({
          startDate: "2027-03-01",
          recruitingStartDate: startDate,
          recruitingEndDate: endDate,
          recruitingStartTime: "00:00",
          recruitingEndTime: "23:00",
        })

      if (ok) expect(attempt).not.toThrow()
      else expect(attempt).toThrow(mock.GenerationCreateError)
    })

    it("비었거나 반쪽이거나 순서가 어긋나면 거절하고 기수를 만들지 않는다", () => {
      for (const overrides of [
        {
          recruitingStartDate: "",
          recruitingStartTime: "",
          recruitingEndDate: "",
          recruitingEndTime: "",
        },
        { recruitingEndDate: "", recruitingEndTime: "" },
        { recruitingStartTime: "" },
        // 종료가 시작보다 앞
        { recruitingEndDate: "2027-02-08", recruitingEndTime: "08:59" },
        { recruitingEndDate: "2027-02-07" },
        // 종료가 활동 시작(2027-03-01 00:00)과 같은 분에 닿으면 59.999초라 활동 시작을 넘는다
        {
          recruitingStartDate: "2027-02-20",
          recruitingEndDate: "2027-03-01",
          recruitingEndTime: "00:00",
        },
      ]) {
        expect(() => created(overrides)).toThrow(mock.GenerationCreateError)
      }
      expect(
        mock.listMockGenerations().some((item) => item.generation === "12"),
      ).toBe(false)
    })

    it("활동 시작 하루 전 종료는 된다", () => {
      expect(() =>
        created({
          recruitingEndDate: "2027-02-28",
          recruitingEndTime: "23:58",
        }),
      ).not.toThrow()
    })

    it("수정할 때 종료만 고쳐도 되고, 모두 비어 있는 기수는 비운 채 저장해도 된다", () => {
      const { id } = created()

      mock.updateMockGeneration(id, {
        info: {
          ...input("12"),
          recruitingEndDate: "2027-02-20",
          recruitingEndTime: "18:00",
        },
      })
      expect(mock.getMockGenerationDetail(id)).toMatchObject({
        ...recruiting,
        recruitingEndDate: "2027-02-20",
        recruitingEndTime: "18:00",
      })

      // 11기는 기간이 없다. 활동 기간만 고쳐도 기간은 비어 있다
      mock.updateMockGeneration("11", { info: input("11") })
      expect(mock.getMockGenerationDetail("11")).toMatchObject({
        recruitingStartDate: "",
        recruitingEndDate: "",
      })
    })

    it("기간이 없는 기수에 처음 기간을 정할 수 있고, 하나만 정하거나 규칙을 어기면 거절한다", () => {
      for (const info of [
        {
          ...input("11"),
          recruitingStartDate: "2027-02-08",
          recruitingStartTime: "09:00",
        },
        { ...input("11"), ...recruiting, recruitingEndDate: "2027-02-03" },
      ]) {
        expect(() => mock.updateMockGeneration("11", { info })).toThrow(
          mock.GenerationUpdateError,
        )
      }
      expect(mock.getMockGenerationDetail("11").recruitingStartDate).toBe("")

      mock.updateMockGeneration("11", {
        info: { ...input("11"), ...recruiting },
      })
      expect(mock.getMockGenerationDetail("11")).toMatchObject(recruiting)
    })

    it("활동 시작을 기존 공식 리크루팅 종료 이전으로 당기면 거절하고 아무것도 바꾸지 않는다", () => {
      const { id } = created()

      expect(() =>
        mock.updateMockGeneration(id, {
          info: { ...input("12"), startDate: "2027-02-20" },
        }),
      ).toThrow(mock.GenerationUpdateError)
      expect(mock.getMockGenerationDetail(id).startDate).toBe("2027-03-01")
    })

    it("시작 전에는 모든 권한이 있고, 시작한 뒤에는 시작 시각과 파트 삭제를 막고, 종료한 뒤에는 모두 닫는다", () => {
      const { id } = created({ parts: ["PM", "Design"] })

      expect(mock.getMockGenerationDetail(id)).toMatchObject({
        canEdit: true,
        canEditRecruitingStart: true,
        canEditParts: true,
        canDeleteParts: true,
        canDelete: true,
      })

      vi.setSystemTime(new Date("2027-02-08T09:00:00+09:00"))
      expect(mock.getMockGenerationDetail(id)).toMatchObject({
        canEdit: true,
        canEditRecruitingStart: false,
        canEditParts: true,
        canDeleteParts: false,
        canDelete: false,
      })

      vi.setSystemTime(new Date("2027-02-22T23:59:59.999+09:00"))
      expect(mock.getMockGenerationDetail(id)).toMatchObject({
        canEdit: false,
        canEditRecruitingStart: false,
        canEditParts: false,
        canDeleteParts: false,
        canDelete: false,
      })
    })

    it("시작한 뒤에는 시작 시각을 보내기만 해도 거절하고 종료 시각은 고칠 수 있다", () => {
      const { id } = created()
      vi.setSystemTime(new Date("2027-02-10T12:00:00+09:00"))

      expect(() =>
        mock.updateMockGeneration(id, {
          info: { ...input("12"), ...recruiting },
        }),
      ).toThrow(mock.GenerationUpdateError)

      mock.updateMockGeneration(id, {
        info: {
          ...input("12"),
          recruitingEndDate: "2027-02-25",
          recruitingEndTime: "12:00",
        },
      })
      expect(mock.getMockGenerationDetail(id)).toMatchObject({
        recruitingStartDate: "2027-02-08",
        recruitingEndDate: "2027-02-25",
      })
    })

    it("설정이 닫힌 기수는 기수 정보도 파트도 고칠 수 없다", () => {
      const { id } = created({ parts: ["PM"] })
      vi.setSystemTime(new Date("2027-02-23T00:00:00+09:00"))

      expect(() =>
        mock.updateMockGeneration(id, { info: input("12") }),
      ).toThrow(mock.GenerationUpdateError)
      expect(() =>
        mock.updateMockGeneration(id, {
          parts: { ...noPartChanges, added: ["Web"] },
        }),
      ).toThrow(mock.GenerationUpdateError)
    })
  })

  describe("새 기수 생성 가능 시점", () => {
    // 11기 종료일 2026-08-31의 50일 전은 2026-07-12이다
    const OPEN = "2026-07-12T00:00:00+09:00"

    it("번호가 가장 큰 기수의 종료일 50일 전 0시(한국 시간)부터 만들 수 있다", () => {
      expect(mock.getMockCreationEligibility(Date.parse(OPEN) - 1)).toEqual({
        canCreate: false,
        creatableAt: "2026-07-11T15:00:00Z",
      })
      expect(mock.getMockCreationEligibility(Date.parse(OPEN))).toEqual({
        canCreate: true,
        creatableAt: "2026-07-11T15:00:00Z",
      })
    })

    it("기수 번호를 바꾸면 바뀐 번호 기준으로 가장 큰 기수를 본다", () => {
      // 운영 중인 11기를 20기로 바꾸고 종료일을 2027-02-28로 늘린다
      mock.updateMockGeneration("11", {
        info: {
          ...input("20"),
          startDate: "2026-03-01",
          endDate: "2027-02-28",
        },
      })

      // 20기의 종료일 2027-02-28의 50일 전은 2027-01-09이다
      expect(mock.getMockCreationEligibility(Date.parse(NOW))).toEqual({
        canCreate: false,
        creatableAt: "2027-01-08T15:00:00Z",
      })
    })

    it("만들 수 없는 때는 생성도 거절한다", () => {
      vi.setSystemTime(new Date("2026-07-11T23:59:00+09:00"))

      expect(() => mock.createMockGeneration(createInput("12"))).toThrow(
        mock.GenerationCreateError,
      )
    })

    it("기수가 모두 없어지면 만들 수 있다", () => {
      // 모든 예시 기수의 활동이 끝나기 전이라 지울 수 있는 때
      vi.setSystemTime(new Date("2021-01-01T00:00:00+09:00"))
      for (const { id } of mock.listMockGenerations())
        mock.removeMockGeneration(id)

      expect(mock.getMockCreationEligibility(0)).toEqual({
        canCreate: true,
        creatableAt: null,
      })
    })
  })

  describe("활동 파트 추가·삭제", () => {
    const created = (parts: string[] = ["PM", "Design"]) =>
      mock.createMockGeneration(createInput("12", { parts }))

    it("추가, 이름 변경, 삭제를 한 번에 반영하고 새 파트는 맨 뒤에 새 partId로 붙는다", () => {
      const { id } = created(["PM", "Design", "Web"])
      const [pm, design] = mock.getMockGenerationDetail(id).parts
      if (!pm || !design) throw new Error("샘플 파트 부족")

      mock.updateMockGeneration(id, {
        parts: {
          renamed: [{ partId: pm.partId, name: "Product" }],
          added: [" iOS "],
          deletedIds: [design.partId],
        },
      })

      const { parts } = mock.getMockGenerationDetail(id)
      expect(parts.map((part) => part.name)).toEqual(["Product", "Web", "iOS"])
      expect(parts[0]?.partId).toBe(pm.partId)
      expect(new Set(parts.map((part) => part.partId)).size).toBe(3)
    })

    it("지운 파트와 같은 이름을 새로 추가할 수 있다", () => {
      const { id } = created()
      const [pm] = mock.getMockGenerationDetail(id).parts
      if (!pm) throw new Error("샘플 파트 부족")

      mock.updateMockGeneration(id, {
        parts: { renamed: [], added: ["PM"], deletedIds: [pm.partId] },
      })

      const { parts } = mock.getMockGenerationDetail(id)
      expect(parts.map((part) => part.name)).toEqual(["Design", "PM"])
      expect(parts.some((part) => part.partId === pm.partId)).toBe(false)
    })

    it("같은 파트를 고치면서 지우거나, 없는 파트를 지우거나, 최종 이름이 겹치면 거절하고 아무것도 바꾸지 않는다", () => {
      const { id } = created()
      const [pm, design] = mock.getMockGenerationDetail(id).parts
      if (!pm || !design) throw new Error("샘플 파트 부족")

      for (const parts of [
        {
          renamed: [{ partId: pm.partId, name: "Product" }],
          added: [],
          deletedIds: [pm.partId],
        },
        { renamed: [], added: [], deletedIds: ["999"] },
        // 삭제 없이 겹치는 이름을 추가
        { renamed: [], added: ["Design"], deletedIds: [] },
        // 지우는 파트가 있어도 남는 파트와 겹치면 안 된다
        { renamed: [], added: ["Design"], deletedIds: [pm.partId] },
      ]) {
        expect(() => mock.updateMockGeneration(id, { parts })).toThrow(
          mock.GenerationUpdateError,
        )
      }
      expect(partNames(id)).toEqual(["PM", "Design"])
    })

    it("공식 리크루팅 시작 전에는 저장된 파트를 지울 수 있고, 시작한 뒤에는 지울 수 없지만 추가·이름 변경은 된다", () => {
      const { id } = created()
      const [pm] = mock.getMockGenerationDetail(id).parts
      if (!pm) throw new Error("샘플 파트 부족")
      vi.setSystemTime(new Date("2027-02-10T12:00:00+09:00"))

      expect(() =>
        mock.updateMockGeneration(id, {
          parts: { renamed: [], added: [], deletedIds: [pm.partId] },
        }),
      ).toThrow(mock.GenerationUpdateError)
      mock.updateMockGeneration(id, {
        parts: {
          renamed: [{ partId: pm.partId, name: "Product" }],
          added: ["Web"],
          deletedIds: [],
        },
      })
      expect(partNames(id)).toEqual(["Product", "Design", "Web"])
    })

    it("공식 리크루팅 기간이 없는 기수의 저장된 파트는 지울 수 없다", () => {
      const [pm] = firstTwoParts("11")

      expect(() =>
        mock.updateMockGeneration("11", {
          parts: { renamed: [], added: [], deletedIds: [pm.partId] },
        }),
      ).toThrow(mock.GenerationUpdateError)
    })

    it("파트가 없는 기수에도 파트를 추가할 수 있다", () => {
      const { id } = created([])
      expect(partNames(id)).toEqual([])

      mock.updateMockGeneration(id, {
        parts: { renamed: [], added: ["PM", "Design"], deletedIds: [] },
      })

      expect(partNames(id)).toEqual(["PM", "Design"])
    })
  })

  it("확인 모달을 연 사이 리크루팅이 시작된 기수는 409로 거절하고 지우지 않는다", () => {
    const { id } = mock.createMockGeneration(createInput("12"))
    expect(mock.getMockGenerationDetail(id).canDelete).toBe(true)
    vi.setSystemTime(new Date("2027-02-08T09:00:00+09:00"))

    expect(() => mock.removeMockGeneration(id)).toThrow(
      expect.objectContaining({ status: 409, code: "ORGANIZATION-0111" }),
    )
    expect(mock.getMockGenerationDetail(id).generation).toBe("12")
  })

  it("리크루팅이 시작된 뒤의 파트 삭제는 화면이 알아볼 수 있는 서버 코드로 거절한다", () => {
    const { id } = mock.createMockGeneration(
      createInput("12", { parts: ["PM", "Design"] }),
    )
    const partId = mock.getMockGenerationDetail(id).parts[0]?.partId ?? ""
    vi.setSystemTime(new Date("2027-02-08T09:00:00+09:00"))

    expect(() =>
      mock.updateMockGeneration(id, {
        parts: { renamed: [], added: [], deletedIds: [partId] },
      }),
    ).toThrow(expect.objectContaining({ status: 409, code: "RECRUITING-0602" }))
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
